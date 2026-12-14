# Python 3.6+. Used locally or streamed over SSH. No installed remote service.
import os, sys, sqlite3, json, glob, shutil, re, subprocess, hashlib, tempfile, base64
from pathlib import Path
HOME = Path.home()
CODEX = Path(os.environ.get('CODEX_HOME') or HOME / '.codex')
UUID = re.compile(r'[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}',re.I)
WIN = os.name=='nt'
def exe(name,ext=False):
    suffix='.exe' if WIN else ''
    binary=name+suffix
    roots=[HOME/'.vscode-server/extensions',HOME/'.vscode/extensions']
    plugin=[]
    if name=='codex':
        for root in roots:
            plugin.extend(root.glob('openai.chatgpt-*/bin/*/'+binary))
    if ext and plugin:return str(max(plugin,key=lambda x:x.stat().st_mtime))
    for folder in (HOME/'.gemini/bin',HOME/'.local/bin',HOME/'.antigravity/bin'):
        if (folder/binary).is_file():return str(folder/binary)
    found=shutil.which(binary)
    if found and Path(found).is_absolute():return found
    if WIN and name=='codex':
        paths=glob.glob(os.path.expandvars(r'%ProgramFiles%\WindowsApps\OpenAI.Codex_*\app\resources\codex.exe'))
        if paths:return sorted(paths)[-1]
    return str(plugin[-1]) if plugin else None

def state(path):
    try:
        with open(path,'rb') as f:
            n=os.fstat(f.fileno()).st_size
            f.seek(max(0,n-1024*1024))
            for line in reversed(f.readlines()):
                if b'event_msg' not in line:continue
                try:r=json.loads(line)
                except ValueError:continue
                if r.get('type')!='event_msg':continue
                t=r['payload'].get('type')
                s={'task_started':'busy','task_complete':'idle','turn_aborted':'aborted','user_message':'busy'}.get(t)
                if s:return s,str(n)
        return 'unknown',str(n)
    except OSError:return 'missing',''

def codex_rows(key=None,include_path=False):
    dbs=list(CODEX.glob('state_*.sqlite'))
    if not dbs:return []
    db=sqlite3.connect(max(dbs,key=lambda x:x.stat().st_mtime).resolve().as_uri()+'?mode=ro',uri=True,timeout=3)
    db.row_factory=sqlite3.Row
    try:
        sql="SELECT * FROM threads WHERE archived=0 AND source IN ('cli','vscode','exec','appServer','app_server','desktop')"
        result=[]
        for row in db.execute(sql+(' AND id=?' if key else '')+' ORDER BY updated_at DESC LIMIT 250',(key,) if key else ()):
            r=dict(row)
            source=(r.get('originator') or r['source']).lower()
            kind='desktop' if 'desktop' in source or 'appserver' in source else ('vscode' if r['source']=='vscode' else 'cli')
            status,version=state(r['rollout_path'])
            result.append(dict(id=r['id'],kind=kind,engine='codex',cwd=r['cwd'],title=(r.get('name') or r['title'] or r['id'])[:120],model=r.get('model') or '',time=r['updated_at'],status=status,version=version))
            if include_path:result[-1]['rollout']=r['rollout_path']
        return result
    finally:db.close()

def invoke(args,cwd,timeout=7000):
    p=subprocess.run(args,cwd=cwd,stdin=subprocess.DEVNULL,stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=timeout)
    if p.returncode:raise RuntimeError((p.stderr or p.stdout).decode('utf8','replace')[-600:] or 'exit '+str(p.returncode))
    return p.stdout.decode('utf8','replace').strip()

def summary_index(root):
    from urllib.parse import urlparse,unquote
    path=root/'conversation_summaries.db'
    if not path.is_file():return {}
    db=sqlite3.connect(path.resolve().as_uri()+'?mode=ro',uri=True,timeout=2)
    result={}
    try:
        db.row_factory=sqlite3.Row
        columns={r[1] for r in db.execute('pragma table_info(conversation_summaries)')}
        fields=[k for k in 'conversation_id title status not_fully_idle killed workspace_uris parent_conversation_id last_modified_time step_count'.split() if k in columns]
        if not {'conversation_id','workspace_uris'}.issubset(fields):return {}
        for row in db.execute('select '+','.join(fields)+' from conversation_summaries'):
            item=dict(row)
            try:uris=json.loads(item['workspace_uris'])
            except (ValueError,TypeError):continue
            paths=[]
            for uri in uris or []:
                if not isinstance(uri,str) or not uri.startswith('file:///'):continue
                work=unquote(urlparse(uri).path)
                if WIN:work=work.lstrip('/').replace('/','\\')
                if os.path.isabs(work):paths.append(os.path.normpath(work))
            item['paths']=paths
            result[item['conversation_id']]=item
        return result
    finally:db.close()

def final_step(root,uid,count):
    # Stale summaries can survive a CLI continuation of an IDE conversation.
    if not count:return None
    log=root/'brain'/uid/'.system_generated/logs/transcript.jsonl'
    try:
        with log.open('rb') as src:
            src.seek(max(0,src.seek(0,2)-262144))
            step=json.loads(src.read().rstrip().split(b'\n')[-1])
        if (step.get('step_index')!=count-1 or step.get('type')!='PLANNER_RESPONSE'
            or step.get('source')!='MODEL' or step.get('status')!='DONE'):return None
        match=re.match(r'^(COMPLETE|BLOCKED)\b',str(step.get('content','')).strip(),re.I)
        return match.group(1).lower() if match else 'reply'
    except (OSError,ValueError,AttributeError):return None

def agy_index(folder,root=None,warnings=None):
    root=root or HOME/'.gemini/antigravity'
    try:summaries=summary_index(root)
    except sqlite3.Error as e:
        if warnings is not None:warnings.append(str(e))
        summaries={}

    # Match the project URI in metadata only. Never read message payloads.
    dbdir=root/'conversations'
    projects=[]
    for f in (HOME/'.gemini/config/projects').glob('*.json'):
        try:
            project=json.loads(f.read_text(encoding='utf-8-sig'))
            for item in project['projectResources']['resources']:
                uri=item['folderUri']
                if not uri.startswith('file:///'):continue
                from urllib.parse import urlparse,unquote
                work=unquote(urlparse(uri).path)
                if WIN:work=work.lstrip('/').replace('/','\\')
                if os.path.isabs(work):projects.append((uri.encode(),work,project['id'].encode()))
        except (OSError,ValueError,KeyError,TypeError):continue
    if folder and os.path.isabs(folder):
        projects.append((Path(folder).as_uri().encode(),folder,b''))
    rows=[]
    for f in sorted(dbdir.glob('*.db'),key=lambda p:p.stat().st_mtime,reverse=True)[:150]:
        if not UUID.fullmatch(f.stem):continue
        meta=summaries.get(f.stem,{})
        if meta.get('parent_conversation_id'):continue
        try:
            d=sqlite3.connect(f.resolve().as_uri()+'?mode=ro',uri=True,timeout=1)
            try:
                if not d.execute('select 1 from trajectory_meta where cascade_id=?',(f.stem,)).fetchone():continue
                blob=d.execute('select data from trajectory_metadata_blob limit 1').fetchone()[0]
                matches=meta.get('paths') or [p for uri,p,project in projects if uri in blob and project in blob]
                if not matches:continue
                cwd=matches[0] if meta.get('paths') else max(matches,key=len)
                n=d.execute('select count(*) from steps').fetchone()[0]
                status='unknown'
                label=meta.get('status','')
                if meta.get('killed'):status='aborted'
                elif meta.get('not_fully_idle') or label in ('CASCADE_RUN_STATUS_RUNNING','CASCADE_RUN_STATUS_BUSY'):status='busy'
                elif label=='CASCADE_RUN_STATUS_IDLE' and meta.get('step_count')==n:status='idle'
                outcome=final_step(root,f.stem,n) if label=='CASCADE_RUN_STATUS_IDLE' and status in ('idle','unknown') else None
                title=(meta.get('title') or '').strip() or 'Antigravity · '+Path(cwd).name+' · '+f.stem[:8]
                version=str(n)+':'+str(f.stat().st_mtime_ns)+':'+str(meta.get('last_modified_time',''))
                rows.append(dict(engine='agy',kind='cli' if root.name=='antigravity-cli' else 'workspace',store=root.name,status=status,outcome=outcome,id=f.stem,cwd=cwd,model='',time=int(f.stat().st_mtime),title=title,version=version))
            finally:d.close()
        except (OSError,sqlite3.Error,TypeError,IndexError):continue
    return rows


def agy_profile(store):
    if store in ('antigravity','antigravity-ide'):
        return ['--app_data_dir='+store]
    if store not in (None,'antigravity-cli'):raise ValueError('wrongProfile')
    return []


def proxy_ports(env):
    from urllib.parse import urlsplit
    ports=[]
    for key in ('HTTPS_PROXY','https_proxy','HTTP_PROXY','http_proxy','ALL_PROXY','all_proxy'):
        try:
            uri=urlsplit(env.get(key,''))
            if (uri.scheme=='http' and uri.hostname in ('localhost','127.0.0.1') and
                uri.username is None and uri.password is None and uri.port and 1024<=uri.port<=65535
                and not uri.query and not uri.fragment and uri.path in ('','/')):
                ports.append(uri.port)
        except (TypeError,ValueError):pass
    return sorted(set(ports))

def candidates():
    # Only HTTP loopback endpoints explicitly configured by this user or their own agy.
    ports=set(proxy_ports(os.environ))
    binary=exe('agy')
    if sys.platform.startswith('linux') and binary:
        for proc in Path('/proc').glob('[0-9]*'):
            try:
                if proc.stat().st_uid!=os.geteuid() or not (proc/'exe').samefile(binary):continue
                env={}
                with (proc/'environ').open('rb') as f:
                    for item in f.read(262144).split(b'\x00'):
                        key,_,val=item.partition(b'=')
                        if key.upper() in (b'HTTPS_PROXY',b'HTTP_PROXY',b'ALL_PROXY'):
                            env[key.decode()]=val.decode('ascii','ignore')
                ports.update(proxy_ports(env))
            except (OSError,ValueError):continue
    return sorted(ports)[:5]

def probe(port):
    import http.client,ssl,socket
    if port is not None and (type(port) is not int or not 1024<=port<=65535):raise ValueError('badProxyPort')
    # No cookies, access tokens, redirects or model requests. Verify Google's TLS certificate.
    target='oauth2.googleapis.com'
    conn=None
    try:
        conn=http.client.HTTPSConnection('127.0.0.1' if port else target,port or 443,timeout=6,context=ssl.create_default_context())
        if port:conn.set_tunnel(target,443)
        conn.request('GET','/token',headers={'Host':target,'Connection':'close'})
        status=conn.getresponse().status
        if status in (200,400,404,405):return 'ok'
        return 'httpFailed'
    except ssl.SSLError:return 'tlsFailed'
    except (socket.timeout,TimeoutError):return 'networkTimeout'
    except ConnectionRefusedError:return 'proxyOffline' if port else 'networkUnavailable'
    except (OSError,http.client.HTTPException):return 'networkUnavailable'
    finally:
        if conn:conn.close()

def find_routes():
    from concurrent.futures import ThreadPoolExecutor
    ports=candidates()
    if not ports:return []
    with ThreadPoolExecutor(max_workers=5) as pool:
        return [dict(port=p,result=r) for p,r in zip(ports,pool.map(probe,ports))]

def network_error(text):
    return re.search(r'timeout|timed out|network error|dial tcp|connection (?:refused|reset)|no such host|tls handshake|proxyconnect|unreachable|certificate verify',text,re.I)

def agy_auth(binary,store=None):
    if not binary:return None
    try:
        p=subprocess.run([binary]+agy_profile(store)+['login','--status'],stdin=subprocess.DEVNULL,stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=13)
        if p.returncode==0:return True
        error=(p.stderr+(getattr(p,'stdout',None) or b'')).decode('utf8','replace')
        if network_error(error):return None
        if re.search(r'not signed in|not logged in|invalid_grant|revoked|unauthenticated|login required|credentials expired',error,re.I):return False
        return None
    except (OSError,subprocess.TimeoutExpired):return None

def agy_stores(folder,warnings):
    seen=set()
    for name in ['antigravity-cli','antigravity','antigravity-ide']:
        root=HOME/'.gemini'/name
        if not root.is_dir():continue
        for row in agy_index(folder,root,warnings):
            if row['id'] not in seen:
                seen.add(row['id'])
                yield row

def reconcile_status(row,listing):
    for line in listing.splitlines():
        cols=line.split()
        if len(cols)>=6 and cols[0]==row['id']:
            flag=cols[5].lower()
            if flag in ('idle','busy'):row['status']=flag
            elif flag=='active' and row.get('outcome') and row['status']=='unknown':row['status']='idle'
            return

def scan(q):
    data={'codex':exe('codex'),'agy':exe('agy'),'rows':[],'warnings':[]}
    data['codexModels']=codex_models()
    try:
        data['rows']=codex_rows()
        for row in data['rows']:row['modelLocked']=writer_locked(row['id'])
    except Exception as e:data['warnings'].append(str(e))
    folder=q.get('folder') or str(HOME)
    data['rows'].extend(agy_stores(folder,data['warnings']))
    data['agyAuth']=agy_auth(data['agy'])
    data['python']=sys.version.split()[0]
    data['agyPort']=q.get('agyPort')
    ports=proxy_ports({'HTTPS_PROXY':os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy') or ''})
    data['envPort']=ports[0] if ports else None
    if data['agy'] and os.path.isdir(folder):
        try:
            out=invoke([data['agy'],'conversations','list','--sort','age','--limit','100'],folder,15)
            for line in out.splitlines():
                m=UUID.search(line)
                if m and not any(row['id']==m.group() for row in data['rows']):data['rows'].append(dict(id=m.group(),engine='agy',kind='cli',cwd=folder,title=line.strip()[:120],status='unknown',version='',model='',time=0))
            if out and not UUID.search(out) and 'no saved conversations' not in out.lower():data['warnings'].append('agy: no full conversation IDs in listing')
        except Exception as e:data['warnings'].append(str(e))
    # A running IDE may leave its cached summary behind the actual conversation file.
    for store in ('antigravity','antigravity-ide'):
        stale=[s for s in data['rows'] if s.get('store')==store and s['status']=='unknown']
        if not stale or not data['agy']:continue
        try:
            listing=invoke([data['agy']]+agy_profile(store)+['conversations','list','--limit','250'],stale[0]['cwd'],8)
            for row in stale:reconcile_status(row,listing)
        except (RuntimeError,OSError,subprocess.TimeoutExpired):pass
    profiles={None:data['agyAuth'],'antigravity-cli':data['agyAuth']}
    for row in data['rows']:
        if row['engine']!='agy':continue
        store=row.get('store')
        if store not in profiles:profiles[store]=agy_auth(data['agy'],store)
        row['agyAuth']=profiles[store]
    data['rows'].sort(key=lambda s:s.get('time') or 0,reverse=True)
    return data

def check(q):
    s=q['session']
    if not UUID.fullmatch(s['id']):raise ValueError('Invalid session ID')
    if not os.path.isabs(s['cwd']) or not os.path.isdir(s['cwd']):raise ValueError('Invalid workspace')
    if s['engine']=='agy':
        if s.get('store') in ('antigravity-cli','antigravity','antigravity-ide'):
            row=next((r for r in agy_index(s['cwd'],HOME/'.gemini'/s['store']) if r['id']==s['id'] and r['cwd']==s['cwd']),None)
            if not row:raise ValueError('wrongProfile')
            if row['status']=='unknown' and exe('agy'):
                try:
                    listing=invoke([exe('agy')]+agy_profile(s['store'])+['conversations','list','--limit','250'],s['cwd'],12)
                    reconcile_status(row,listing)
                except (OSError,RuntimeError,subprocess.TimeoutExpired):pass
            return row
        return dict(status='unknown',version='')
    rows=codex_rows(s['id'])
    if not rows or os.path.normcase(rows[0]['cwd'])!=os.path.normcase(s['cwd']):raise RuntimeError('Session unavailable or workspace changed')
    return rows[0]

def plugin_reply(q):
    s=q['session']
    if s.get('engine')!='agy' or s.get('store') not in ('antigravity','antigravity-ide') or not UUID.fullmatch(s['id']):raise ValueError('badId')
    st=check(q)
    if st['status']=='busy':return None
    log=HOME/'.gemini'/s['store']/'brain'/s['id']/'.system_generated/logs/transcript.jsonl'
    if not log.is_file():raise ValueError('noTranscript')
    with log.open('rb') as f:
        size=f.seek(0,2)
        f.seek(max(0,size-2097152))
        recent=f.readlines()
    reply=None
    for line in reversed(recent):
        try:item=json.loads(line)
        except ValueError:continue
        if item.get('type')=='USER_INPUT':
            if not reply or (q.get('tag') and q['tag'] not in item.get('content','')):return None
            return reply
        if not reply and item.get('type')=='PLANNER_RESPONSE' and item.get('source')=='MODEL' and item.get('status')=='DONE':
            answer=item.get('content')
            if isinstance(answer,str) and answer.strip():reply=answer.strip()[:48000]
    return None

def prepare_agy(s):
    path=exe('agy')
    if not path:raise RuntimeError('noAgy')
    store=s.get('store')
    args=[path]+agy_profile(store)
    # Only these read-only checks are safe to repeat before dispatch.
    for attempt in range(3):
        auth=agy_auth(path,store)
        if auth is False:raise RuntimeError('agyLogin')
        failure='authNetwork'
        if auth is True:
            try:
                listing=invoke(args+['conversations','list','--sort','age','--limit','250'],s['cwd'],15)
                break
            except (RuntimeError,OSError,subprocess.TimeoutExpired) as exc:
                if not isinstance(exc,subprocess.TimeoutExpired) and not network_error(str(exc)):raise RuntimeError('wrongProfile')
                failure='listNetwork'
        if attempt==2:raise RuntimeError(failure)
        time.sleep(2**attempt)
    ids={m.group() for line in listing.splitlines() for m in [UUID.match(line.strip())] if m}
    if s['id'] not in ids:raise RuntimeError('wrongProfile')
    return args

def preflight(q):
    s=q['session']
    check(q)
    if s['engine']=='agy':
        if q.get('tunnelPort') or q.get('agyPort'):
            import socket
            try:
                with socket.create_connection(('127.0.0.1',q.get('tunnelPort') or q['agyPort']),timeout=3):pass
            except OSError:raise RuntimeError('proxyOffline')
        prepare_agy(s)
    return True

def run(q):
    s=q['session']
    st=check(q)
    if st['status'] in ('busy','missing') or st['version']!=q['version']:raise RuntimeError('Session changed before dispatch')
    path=exe(s['engine'],s['kind']=='vscode')
    if not path:raise RuntimeError('CLI unavailable')
    prompt=q['prompt']
    # Plugin transports already tag each dispatch for receipt matching.
    if q.get('discussion') and (s['engine']=='codex' or s.get('store') not in ('antigravity','antigravity-ide')):
        prompt='[Relay] '+prompt
    model=s.get('override')
    if model and not re.fullmatch(r'[a-zA-Z0-9][a-zA-Z0-9_.:/-]{0,119}',model):raise RuntimeError('badModel')
    if s['engine']=='agy':
        args=prepare_agy(s)
        if model:args.extend(['--model',model])
        current=check(q)
        if current['status'] in ('busy','missing') or current['version']!=q['version']:raise RuntimeError('changed')
        if q.get('requestId') and s.get('store') in ('antigravity','antigravity-ide'):
            prompt='[Cat Relay '+q['requestId']+']\n'+prompt
        try:
            raw=invoke(args+['--conversation',s['id'],'--output-format','json','-p',prompt],s['cwd'])
            response=json.loads(raw)
        except (RuntimeError,ValueError,subprocess.TimeoutExpired) as e:
            if isinstance(e,subprocess.TimeoutExpired) or network_error(str(e)):raise RuntimeError('agyDelivery')
            if re.search('not signed in|invalid_grant|revoked',str(e),re.I):raise RuntimeError('agyLogin')
            raise RuntimeError('agyFailed')
        if response.get('error') or response.get('status')=='ERROR':
            if network_error(str(response.get('error'))):raise RuntimeError('agyDelivery')
            if re.search('not signed in|invalid_grant|revoked',str(response.get('error')),re.I):raise RuntimeError('agyLogin')
            if re.search(r'quota|rate.limit|429|resource.exhausted',str(response.get('error')),re.I):raise RuntimeError('quota')
            if re.search(r'permission|approval',str(response.get('error')),re.I):raise RuntimeError('permission')
            raise RuntimeError('agyFailed')
        if response.get('conversation_id')!=s['id']:raise RuntimeError('differentId')
        return response.get('response') or ''
    with tempfile.TemporaryDirectory() as d:
        output=os.path.join(d,'answer.txt')
        args=[path,'exec','-s','workspace-write','--skip-git-repo-check','resume','-o',output,s['id'],'-']
        if model:args[6:6]=['--model',model]
        for binary in dict.fromkeys([path,exe('codex',True),exe('codex')]):
            if not binary:continue
            if binary!=path:
                current=check(q)
                if current['status']!='idle' or current['version']!=q['version']:raise RuntimeError('changed')
            args[0]=binary
            p=subprocess.run(args,cwd=s['cwd'],input=prompt.encode('utf8'),stdout=subprocess.DEVNULL,stderr=subprocess.PIPE,timeout=7000)
            if not p.returncode:break
            err=p.stderr.decode('utf8','replace')
            if re.search(r'(thread/resume|failed to initialize thread persistence).*already has an active writer',err,re.I):raise RuntimeError('writerBusy')
            if not re.search(r'thread/resume.*paginated_threads is not supported yet',err,re.I):raise RuntimeError(err[-500:])
        else:raise RuntimeError('codexOutdated')
        return Path(output).read_text(encoding='utf8').strip()


def snapshot(q):
    folder=Path(q['folder'])
    if not folder.is_absolute() or not folder.is_dir():raise ValueError('Invalid workspace')
    history=folder/'.ai-relay-history'
    if history.is_symlink():raise ValueError('Invalid history folder')
    if q['op']=='backups':
        if not history.is_dir():return []
        entries=[f for f in history.glob('*.md') if not f.is_symlink() and f.is_file() and re.fullmatch('[0-9a-f]{64}',f.stem)]
        return [dict(id=f.stem,time=int(f.stat().st_mtime),size=f.stat().st_size) for f in sorted(entries,key=lambda f:f.stat().st_mtime,reverse=True)[:100]]
    if not re.fullmatch('[0-9a-f]{64}',q['id']):raise ValueError('invalid')
    file=history/(q['id']+'.md')
    if file.is_symlink() or not file.is_file() or file.stat().st_size>2000000:raise ValueError('invalid')
    raw=file.read_bytes()
    if hashlib.sha256(raw).hexdigest()!=q['id']:raise ValueError('changed')
    text=raw.decode('utf-8-sig')
    if q['op']=='backup':
        current=docs(dict(folder=str(folder),op='docs'))
        return dict(text=text,before={k:v['hash'] for k,v in current.items()})
    return docs(dict(op='plan',folder=str(folder),before=q['before']),raw)


def writer_locked(thread):
    # Probe the existing lock without creating, deleting or stealing it.
    if WIN or not UUID.fullmatch(thread):return False
    import fcntl
    lock=CODEX/'thread-writer-locks'/(thread+'.lock')
    try:
        if lock.is_symlink() or not lock.is_file():return False
        with lock.open('rb') as f:
            try:fcntl.flock(f,fcntl.LOCK_SH|fcntl.LOCK_NB)
            except BlockingIOError:return True
    except OSError:pass
    return False

def queue_codex(q,data):
    if q['session'].get('override'):raise RuntimeError('modelLocked')
    # The original writer owns this thread. Do not start a second writer.
    s=q['session']
    st=check(q)
    if st['version']!=q['version'] or st['status']!='idle':raise RuntimeError('changed')
    for path in dict.fromkeys([exe('codex',True),exe('codex')]):
        if not path:continue
        try:
            help_text=subprocess.run([path,'queue','--help'],cwd=s['cwd'],stdin=subprocess.DEVNULL,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,timeout=10).stdout
        except (subprocess.TimeoutExpired,OSError):continue
        if b'--thread' in help_text and b'--message' in help_text:break
    else:raise RuntimeError('writerBusy')
    text=q['prompt'].strip()+'\n\n[Cat Relay '+q['requestId']+']'
    if len(text.encode('utf8'))>(24000 if WIN else 120000):raise RuntimeError('queueTooLong')
    current=check(q)
    if current['version']!=st['version'] or current['status']!='idle':raise RuntimeError('changed')
    try:
        p=subprocess.run([path,'queue','--thread',s['id'],'--message',text],cwd=s['cwd'],stdin=subprocess.DEVNULL,stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=30)
    except OSError:raise RuntimeError('writerBusy')
    except subprocess.TimeoutExpired:p=None
    data.update(status='queued',offset=int(st['version']),messageHash=hashlib.sha256(text.encode()).hexdigest())
    if p is None or p.returncode:data['queueUnknown']=True
    return dict(queued=True)

def queue_result(q,data):
    s=q['session']
    rows=codex_rows(s['id'],True)
    if not rows or rows[0]['cwd']!=s['cwd']:raise ValueError('changed')
    with open(rows[0]['rollout'],'rb') as f:
        if os.fstat(f.fileno()).st_size<data['offset']:raise ValueError('changed')
        f.seek(data['offset'])
        turn=None
        active=None
        for line in f:
            if not line.endswith(b'\n'):break
            try:r=json.loads(line)
            except ValueError:continue
            if r.get('type')!='event_msg':continue
            x=r.get('payload',{})
            event=x.get('type')
            item=x.get('item') or {}
            if event=='task_started':
                active=x.get('turn_id')
                if turn and active!=turn:raise ValueError('changed')
            if event=='user_message':
                msg=x.get('message')
                if active and isinstance(msg,str) and hashlib.sha256(msg.encode()).hexdigest()==data['messageHash']:
                    turn=active
                elif turn:raise ValueError('changed')
            if event=='item_completed' and item.get('type')=='UserMessage':
                msg=''.join(i.get('text','') for i in item.get('content',[]))
                if hashlib.sha256(msg.encode()).hexdigest()==data['messageHash'] and x.get('thread_id')==s['id']:
                    turn=x.get('turn_id')
                elif turn:raise ValueError('changed')
            if event in ('task_complete','turn_aborted'):active=None
            if turn and x.get('turn_id')==turn:
                if event=='turn_aborted':return dict(status='failed',error='queueAborted')
                if event=='task_complete':
                    answer=x.get('last_agent_message')
                    if not isinstance(answer,str) or not answer.strip():return dict(status='failed',error='queueAborted')
                    if f.read(1):raise ValueError('changed')
                    return dict(status='done',version=str(f.tell()),answer=answer)
    return dict(status='queued',started=bool(turn),unknown=data.get('queueUnknown',False))

def receipt(q):
    # A pending record is never permission to run the same request twice.
    key=q['requestId']
    if not re.fullmatch('[a-f0-9]{32}',key):raise ValueError('invalid')
    s=q['session']
    owner=[s['engine'],s['id'],s['cwd'],s.get('store')]
    root=HOME/'.cat-relay'/'receipts'
    if root.parent.is_symlink() or root.is_symlink():raise ValueError('invalid')
    f=root/(key+'.json')
    if f.is_symlink():raise ValueError('invalid')
    if f.exists():
        try:data=json.loads(f.read_text('utf8'))
        except ValueError:raise ValueError('uncertain')
        if data['owner']!=owner:raise ValueError('changed')
        if q['op']=='receipt':
            if data.get('status')=='queued':return queue_result(q,data)
            if (s['engine']=='agy' and s.get('store') in ('antigravity','antigravity-ide')
                and (data.get('status')=='pending' or data.get('error')=='agyDelivery')):
                try:
                    current=check(q)
                    if current['status']=='idle':
                        answer=plugin_reply(dict(q,tag='[Cat Relay '+key+']'))
                        if answer and check(q)['version']==current['version']:
                            return dict(status='done',answer=answer,version=current['version'])
                except (OSError,ValueError,RuntimeError):pass
                if data.get('error')=='agyDelivery':return dict(status='checkingAgy')
            return data
        if data.get('digest')!=hashlib.sha256(q['prompt'].encode()).hexdigest():raise ValueError('changed')
        if data.get('status')=='done':return data['answer']
        raise ValueError('uncertain')
    if q['op']=='receipt':return {'status':'missing'}
    root.mkdir(mode=0o700,parents=True,exist_ok=True)
    for old in root.glob('*.json'):
        try:
            if re.fullmatch('[a-f0-9]{32}',old.stem) and not old.is_symlink() and time.time()-old.stat().st_mtime>7*86400:old.unlink()
        except OSError:pass
    data=dict(owner=owner,status='pending',digest=hashlib.sha256(q['prompt'].encode()).hexdigest())
    fd=os.open(str(f),os.O_CREAT|os.O_EXCL|os.O_WRONLY,0o600)
    with os.fdopen(fd,'w') as out:
        json.dump(data,out)
        out.flush()
        os.fsync(out.fileno())
    try:
        if s['engine']=='codex' and writer_locked(s['id']):return queue_codex(q,data)
        try:answer=run(q)
        except RuntimeError as exc:
            if str(exc)=='writerBusy' and s['engine']=='codex':return queue_codex(q,data)
            raise
        data.update(status='done',answer=answer)
        try:data['version']=check(q)['version']
        except Exception:pass
        return answer
    except Exception as exc:
        data.update(status='failed',error=str(exc)[:300] if isinstance(exc,(RuntimeError,ValueError)) else 'uncertain')
        raise
    finally:
        fd,name=tempfile.mkstemp(dir=str(root))
        with os.fdopen(fd,'w') as out:
            json.dump(data,out)
            out.flush()
            os.fsync(out.fileno())
        os.replace(name,str(f))

def docs(q,restore=None):
    folder=Path(q['folder'])
    if not folder.is_absolute() or not folder.is_dir():raise ValueError('Invalid workspace')
    data={}
    for name in ('PLAN.md','PROGRESS.md'):
        f=folder/name
        if f.is_symlink() or (f.exists() and not f.is_file()):raise ValueError('Unsupported workspace file')
        if f.exists() and f.stat().st_size>2000000:raise ValueError(name+' > 2MB')
        raw=f.read_bytes() if f.exists() else b''
        full=raw.decode('utf-8-sig')
        data[name]=dict(hash=hashlib.sha256(raw).hexdigest(),text=full[-32000:],head=full[:2400],length=len(full),exists=f.exists())
        if name=='PLAN.md':original=raw
    if q['op']=='plan':
        if any(data[k]['hash']!=q['before'][k] for k in data):raise ValueError('Workspace changed during review')
        if restore is not None:payload=restore
        else:
            plan=q['plan'].strip()
            if not plan or len(plan)>64000:raise ValueError('Invalid plan')
            payload=(plan+'\n').encode('utf8')
            if data['PLAN.md']['length']>12000:
                payload=original+b'\n\n<!-- Cat Relay: next step -->\n'+payload
        if len(payload)>2000000:raise ValueError('PLAN.md > 2MB')
        f=folder/'PLAN.md'
        if f.exists():
            history=folder/'.ai-relay-history'
            if history.is_symlink():raise ValueError('Invalid history folder')
            history.mkdir(exist_ok=True)
            backup=history/(data['PLAN.md']['hash']+'.md')
            if not backup.exists():
                with backup.open('xb') as dest:dest.write(original)
            if backup.is_symlink() or backup.stat().st_size!=len(original) or backup.read_bytes()!=original:raise ValueError('changed')
        fd,tmp=tempfile.mkstemp(dir=str(folder),prefix='.relay-')
        try:
            with os.fdopen(fd,'wb') as h:
                h.write(payload)
                h.flush()
                os.fsync(h.fileno())
            current=docs(dict(folder=str(folder),op='docs'))
            if any(current[k]['hash']!=q['before'][k] for k in current):raise ValueError('changed')
            if f.exists() and not WIN:os.chmod(tmp,f.stat().st_mode & 0o777)
            os.replace(tmp,str(f))
        finally:
            if os.path.exists(tmp):os.remove(tmp)
        return dict(hash=hashlib.sha256(payload).hexdigest())
    return data
# Optional Antigravity Stop hook. The controller must explicitly arm one session.
import time
HOOK_LIFE=1800
HOOK_TAG=re.compile(r'\[CatRelay-[0-9a-f]{24}\]')

def hook_path(s):
    if not UUID.fullmatch(s['id']) or s.get('store') not in ('antigravity','antigravity-ide'):
        raise ValueError('badId')
    return HOME/'.cat-relay'/'pending'/s['id']

def hook_read(f):
    try:
        v=json.loads(f.read_text('utf8'))
        if isinstance(v,dict) and time.time()<v['expires']:return v
    except (OSError,KeyError,TypeError,ValueError):pass
    return {}

def hook_write(f,obj,life=HOOK_LIFE):
    f.parent.mkdir(mode=0o700,parents=True,exist_ok=True)
    fd,temp=tempfile.mkstemp(dir=str(f.parent),prefix='.tmp-')
    try:
        with os.fdopen(fd,'w',encoding='utf8') as stream:
            json.dump(dict(obj,expires=time.time()+life),stream)
        os.replace(temp,str(f))
    finally:
        if os.path.exists(temp):os.unlink(temp)

def hook_exchange(q):
    s=q['session']
    folder=hook_path(s)
    tag=q['tag']
    if not HOOK_TAG.fullmatch(tag):raise ValueError('badId')
    ticket=hook_read(folder/'ticket')
    if q['action']=='arm':
        if ticket and ticket['tag']!=tag:raise ValueError('busy')
        hook_write(folder/'ticket',dict(tag=tag,first=tag,turn=0,store=s['store']))
        return True
    if not ticket or ticket['tag']!=tag:return False
    if q['action']=='close':
        (folder/'ticket').unlink()
        for name in ('answer','next'):
            f=folder/name
            if f.exists() and hook_read(f).get('tag')==tag:f.unlink()
        return True
    answer=hook_read(folder/'answer')
    if answer.get('tag')!=tag:return False
    if q['action']=='fetch':return answer['text']
    if q['action']=='send':
        if not HOOK_TAG.fullmatch(q['next']) or ticket['turn']>=50:raise ValueError('limit')
        if time.time()>answer['expires']-10:return False
        hook_write(folder/'next',dict(tag=tag,next=q['next'],prompt=q['prompt']),12)
        for i in range(48):
            current=hook_read(folder/'ticket')
            if current.get('tag')==q['next']:return True
            time.sleep(.25)
        raise ValueError('hookLost')
    return False

def handle_stop(event,wait=HOOK_LIFE):
    if (event.get('hookEventName')!='Stop' or event.get('error') or
        event.get('terminationReason') not in ('NO_TOOL_CALL',None,'')):return {}
    sid=event.get('conversationId','')
    if not UUID.fullmatch(sid):return {}
    folder=HOME/'.cat-relay'/'pending'/sid
    ticket=hook_read(folder/'ticket')
    if not ticket:return {}
    tag=ticket['tag']
    if ticket['turn']>=51 or ticket['first'] not in (event.get('lastUserInput') or ''):return {}
    if ticket['turn']==0 and event.get('continuationActive'):return {}
    log=HOME/'.gemini'/ticket['store']/'brain'/sid/'.system_generated/logs/transcript.jsonl'
    if Path(event.get('transcriptPath','')).expanduser().resolve()!=log.resolve():return {}
    with log.open('rb') as f:
        f.seek(max(0,f.seek(0,2)-2097152))
        lines=f.readlines()
    for line in reversed(lines):
        try:item=json.loads(line)
        except ValueError:continue
        if item.get('type')=='USER_INPUT':return {}
        if item.get('type')=='PLANNER_RESPONSE' and item.get('source')=='MODEL' and item.get('status')=='DONE':
            text=(item.get('content') or '').strip()
            if not text or len(text)>48000 or item.get('step_index',-1)<=ticket.get('index',-1):return {}
            break
    else:return {}
    if hook_read(folder/'answer').get('tag')==tag:return {}
    hook_write(folder/'answer',dict(tag=tag,text=text),wait)
    until=time.monotonic()+wait
    while time.monotonic()<until:
        if hook_read(folder/'ticket').get('tag')!=tag:return {}
        nxt=hook_read(folder/'next')
        if nxt.get('tag')==tag:
            if not HOOK_TAG.fullmatch(nxt['next']):return {}
            ticket.update(tag=nxt['next'],turn=ticket['turn']+1,index=item['step_index'])
            hook_write(folder/'ticket',ticket)
            for name in ('answer','next'):
                try:(folder/name).unlink()
                except FileNotFoundError:pass
            return dict(decision='continue',reason=nxt['next']+'\n'+nxt['prompt'])
        time.sleep(.4)
    return {}

def configure_hook(folder,remove):
    import shlex
    folder=Path(folder).expanduser().resolve()
    if not folder.is_dir():raise ValueError('Workspace missing')
    prefs=folder/'.agents'/'hooks.json'
    if prefs.is_symlink() or prefs.parent.is_symlink():raise ValueError('Refusing linked settings')
    config=json.loads(prefs.read_text('utf-8-sig')) if prefs.exists() else {}
    if not isinstance(config,dict):raise ValueError('Unsupported hook configuration')
    key='cat-relay-stop-v1'
    args=[sys.executable,str(Path(__file__).resolve()),'--hook']
    command=subprocess.list2cmdline(args) if WIN else ' '.join(map(shlex.quote,args))
    spec={'Stop':[{'type':'command','command':command,'timeout':HOOK_LIFE+30}]}
    if key in config and config[key]!=spec:raise ValueError('Existing entry differs; review manually')
    if remove:
        if key not in config:return
        del config[key]
    else:config[key]=spec
    prefs.parent.mkdir(exist_ok=True)
    fd,temp=tempfile.mkstemp(dir=str(prefs.parent))
    with os.fdopen(fd,'w',encoding='utf8') as stream:json.dump(config,stream,indent=2)
    os.replace(temp,str(prefs))
    print(str(prefs))

if __name__=='__main__' and len(sys.argv)>1:
    if sys.argv[1]=='--hook':
        try:print(json.dumps(handle_stop(json.load(sys.stdin))))
        except Exception:print('{}')
        sys.exit(0)
    if sys.argv[1] in ('--install-hook','--remove-hook'):
        configure_hook(sys.argv[2],sys.argv[1]=='--remove-hook')
        sys.exit(0)


def proxy_environment(q):
    tunnel=q.get('tunnelPort') if q['op'] in ('preflight','run','models') and q.get('proxy') is True else None
    port=tunnel or q.get('agyPort')
    if port is None:return {}
    if type(port) is not int or not 1024<=port<=65535:raise ValueError('badProxyPort')
    if not tunnel and q['op']!='scan' and not (q['op'] in ('preflight','run','models') and q.get('session',{}).get('engine')=='agy'):return {}
    return {k:'http://127.0.0.1:'+str(port) for k in ('HTTPS_PROXY','HTTP_PROXY','https_proxy','http_proxy')}

def codex_models():
    try:
        rows=json.loads((CODEX/'models_cache.json').read_text(encoding='utf8'))['models']
        return [r['slug'] for r in rows if isinstance(r,dict) and r.get('visibility','list')=='list' and isinstance(r.get('slug'),str)]
    except (OSError,ValueError,KeyError,TypeError):return []

def models(q):
    s=q['session']
    if s['engine']=='codex':
        return dict(ids=codex_models(),locked=writer_locked(s['id']))
    binary=exe('agy')
    if not binary:raise RuntimeError('noAgy')
    if q.get('preload'):
        for store in ('antigravity','antigravity-ide','antigravity-cli'):
            if (HOME/'.gemini'/store/'conversations').is_dir():
                return dict(models({'session':dict(s,store=store)}),store=store)
        return None
    raw=invoke([binary]+agy_profile(s.get('store'))+['models'],str(HOME),25)
    return dict(ids=[line.split()[0] for line in raw.splitlines() if '\t' in line and line.strip()],locked=False)

def last_request(q,summary=False):
    s=q['session']
    if s['engine']=='codex':
        rows=codex_rows(s['id'],True)
        if not rows or rows[0]['cwd']!=s['cwd']:raise RuntimeError('changed')
        log=Path(rows[0]['rollout'])
    else:
        if not UUID.fullmatch(s['id']) or s.get('store') not in ('antigravity','antigravity-ide','antigravity-cli'):raise RuntimeError('noRequest')
        log=HOME/'.gemini'/s['store']/'brain'/s['id']/'.system_generated/logs/transcript.jsonl'
    if not log.is_file():raise RuntimeError('noRequest')
    with log.open('rb') as f:
        f.seek(max(0,f.seek(0,2)-4194304))
        for line in reversed(f.readlines()):
            try:item=json.loads(line)
            except ValueError:continue
            if s['engine']=='codex':
                if item.get('type')!='event_msg':continue
                payload=item.get('payload',{})
                if payload.get('type')!='user_message':continue
                msg=payload.get('message','')
            elif item.get('type')=='USER_INPUT':
                msg=item.get('content','').split('<USER_REQUEST>')[-1].split('</USER_REQUEST>')[0]
            else:continue
            msg=msg.strip()
            if not msg or msg.startswith(('[Cat Relay ','[Relay] ','Continue this existing conversation','延续当前会话已有的目标','讨论接力 · ','Discussion relay · ')):continue
            if re.search(r'\[Cat Relay [a-f0-9]{32}\]$',msg):continue
            if summary:return msg[:1500]
            if len(msg)>850:raise RuntimeError('requestLong')
            return msg
    raise RuntimeError('noRequest')

def suggest(session):
    # Only the category and a bounded count leave the host, never the request.
    try:text=last_request({'session':session},summary=True)
    except (OSError,ValueError,RuntimeError,sqlite3.Error,KeyError,TypeError,AttributeError):text=''
    def classify(value):
        if re.search(r'接龙|轮流|你说下一个|背九九|玩.{0,12}游戏|take turns|play a game|turn-taking',value,re.I) and not re.search(r'开发|实现|编写|写代码|build a|implement',value,re.I):return 'game'
        if re.search(r'审查|审阅|验收|排查|检查|修复|纠错|找.{0,3}问题|\b(review|audit|debug|fix|inspect)\b',value,re.I):return 'review'
        if re.search(r'实现|开发|搭建|重构|编写|部署|写.{0,5}代码|\b(implement|build|develop|refactor|deploy)\b',value,re.I):return 'build'
        if re.search(r'讨论|辩论|头脑风暴|聊聊|交流|brainstorm|debate|discuss',value,re.I):return 'talk'
        return ''
    count=re.search(r'(?<![\d.第-])([1-9]\d?)\s*(?:轮(?!流)|rounds?\b|turns?\b)',text,re.I)
    rounds=int(count[1]) if count and int(count[1])<=50 else 0
    cn=re.search(r'(?<![第零一二三四五六七八九十百两])([一二三四五六七八九两]|十)\s*轮(?!流)',text)
    if not rounds and cn:rounds='零一二三四五六七八九十'.index(cn[1].replace('两','二'))
    return dict(kind=classify(text) or classify(session.get('title','')),rounds=rounds)

def main(q):
    # One bridge process per request, never change the SSH host's persistent environment.
    if q['op']=='detectNetwork':return find_routes()
    if q['op']=='probeNetwork':
        if q.get('route',{}).get('mode')=='inherit':
            from urllib.request import getproxies_environment,proxy_bypass_environment
            env=getproxies_environment()
            if env.get('https') and not proxy_bypass_environment('oauth2.googleapis.com',env):
                ports=proxy_ports({'HTTPS_PROXY':env['https']})
                return probe(ports[0]) if ports else 'unsupportedProxy'
        return probe(q.get('testPort'))
    found=find_routes() if q['op']=='scan' and q.get('discoverNetwork') and exe('agy') else []
    if q.get('direct') and q['op'] in ('scan','preflight','run','models'):
        for key in ('HTTPS_PROXY','HTTP_PROXY','ALL_PROXY','https_proxy','http_proxy','all_proxy'):os.environ.pop(key,None)
    os.environ.update(proxy_environment(q))
    if q['op']=='suggest':return [suggest(s) for s in q['sessions']]
    if q['op']=='models':return models(q)
    if q['op']=='lastRequest':return last_request(q)
    if q['op']=='scan':
        data=scan(q)
        data['routes']=found
        return data
    if q['op'] in ('backup','backups','restore'):return snapshot(q)
    if q['op']=='receipt' or (q['op']=='run' and q.get('requestId')):return receipt(q)
    return {'preflight':preflight,'scan':scan,'check':check,'run':run,'docs':docs,'plan':docs,'reply':plugin_reply,'hook':hook_exchange}[q['op']](q)
def entry(payload):
    try:result={'value':main(json.loads(base64.b64decode(payload).decode('utf8')))}
    except subprocess.TimeoutExpired:result={'error':'timedOut'}
    except Exception as e:result={'error':str(e)}
    print('RELAY_JSON:'+json.dumps(result,ensure_ascii=True))
if __name__=='__main__' and len(sys.argv)>1 and sys.argv[1]=='--local':
    entry(sys.stdin.readline().strip())

