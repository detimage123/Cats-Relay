"""Offline tests. All databases, paths and model replies below are fixtures."""
import json
import sqlite3
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import bridge


class RelayChoices(unittest.TestCase):
    def test_model_args(self):
        with patch.object(bridge,'check',return_value={'status':'idle','version':'v'}), patch.object(bridge,'exe',return_value='agy'), patch.object(bridge,'prepare_agy',return_value=['agy']), patch.object(bridge,'invoke') as invoke:
            invoke.return_value='gemini-one\tOne\ngemini-two\tTwo'
            s=dict(id='abc',engine='agy',kind='workspace',cwd='.',override='gemini-two')
            self.assertEqual(bridge.models(dict(session=s))['ids'],['gemini-one','gemini-two'])
            invoke.return_value='{"conversation_id":"abc","response":"ok"}'
            self.assertEqual(bridge.run(dict(session=s,version='v',prompt='test')),'ok')
            self.assertEqual(invoke.call_args[0][0][1:3],['--model','gemini-two'])
            with self.assertRaisesRegex(RuntimeError,'modelLocked'):
                bridge.queue_codex(dict(session=dict(engine='codex',override='test-model')),{})

    def test_local_suggestions(self):
        for msg,kind,rounds in [('成语接龙 6 轮','game',6),('讨论两轮','talk',2),('第3轮审查','review',0),('review code for 2 rounds','review',2),('开发接龙游戏','build',0),('讨论一下 100 轮','talk',0),('hello','',0)]:
            with patch.object(bridge,'last_request',return_value=msg):
                self.assertEqual(bridge.suggest({}),dict(kind=kind,rounds=rounds))
        with patch.object(bridge,'last_request',side_effect=RuntimeError('noRequest')):
            self.assertEqual(bridge.suggest({'title':'修复错误'}),dict(kind='review',rounds=0))

    def test_last_request(self):
        with tempfile.TemporaryDirectory() as folder:
            log=Path(folder)/'events'
            log.write_text('\n'.join(json.dumps(dict(type='event_msg',payload=dict(type='user_message',message=m))) for m in ['original game','Continue this existing conversation and its previous goal.','reply\n\n[Cat Relay '+('f'*32)+']','[Relay] reply']),encoding='utf8')
            with patch.object(bridge,'codex_rows',return_value=[dict(rollout=str(log),cwd=folder)]):
                self.assertEqual(bridge.last_request(dict(session=dict(engine='codex',id='abc',cwd=folder))),'original game')


class NetworkTests(unittest.TestCase):
    def test_candidates(self):
        self.assertEqual(bridge.proxy_ports({'HTTPS_PROXY':'http://localhost:12345','http_proxy':'http://127.0.0.1:12345'}),[12345])
        for value in ['http://user:pass@localhost:12345','http://example.org:12345','http://localhost:99999','socks5://localhost:12345','http://localhost:999','http://localhost:12345/path']:
            self.assertEqual(bridge.proxy_ports({'HTTPS_PROXY':value}),[])
        for port in [True,0,'12345',65536]:
            with self.assertRaises(ValueError):bridge.probe(port)

    def test_auth_status(self):
        with patch.object(bridge.subprocess,'run') as run:
            run.return_value.returncode=1
            run.return_value.stdout=b''
            for text,status in [(b'not signed in',False),(b'invalid_grant',False),(b'not signed in: dial tcp timeout',None),(b'connection refused',None),(b'unknown',None)]:
                run.return_value.stderr=text
                self.assertIs(bridge.agy_auth('agy'),status)
            run.return_value.returncode=0
            self.assertIs(bridge.agy_auth('agy'),True)

class WorkspaceTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.home = Path(tmp.name)
        override = patch.object(bridge, 'HOME', self.home)
        override.start()
        self.addCleanup(override.stop)
        self.root = self.home / '.gemini' / 'antigravity'
        self.project = self.home / 'research demo'
        self.project.mkdir()
        self.uid = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee'
        (self.root / 'conversations').mkdir(parents=True)
        db = self.root / 'conversation_summaries.db'
        with sqlite3.connect(str(db)) as conn:
            conn.execute('CREATE TABLE conversation_summaries(conversation_id, title, status, workspace_uris, step_count)')
            conn.execute('INSERT INTO conversation_summaries VALUES(?,?,?,?,?)',
                         (self.uid, 'Research title', 'CASCADE_RUN_STATUS_IDLE',
                          json.dumps([self.project.as_uri()]), 0))
        conn.close()
        with sqlite3.connect(str(self.root / 'conversations' / (self.uid+'.db'))) as conn:
            conn.execute('CREATE TABLE trajectory_meta(cascade_id)')
            conn.execute('INSERT INTO trajectory_meta VALUES(?)', (self.uid,))
            conn.execute('CREATE TABLE trajectory_metadata_blob(data)')
            conn.execute("INSERT INTO trajectory_metadata_blob VALUES(X'00')")
            conn.execute('CREATE TABLE steps(idx)')
        conn.close()

    def test_title_and_folder_are_independent_of_current_editor(self):
        row, = bridge.agy_index(str(self.home / 'other'))
        self.assertEqual((row['title'], row['status']), ('Research title', 'idle'))
        self.assertEqual(row['cwd'], str(self.project))

    def test_only_matching_model_reply_is_collected(self):
        row, = bridge.agy_index('')
        log = self.root / 'brain' / self.uid / '.system_generated/logs/transcript.jsonl'
        log.parent.mkdir(parents=True)
        events = [
            dict(type='USER_INPUT', content='[test-run]'),
            dict(type='PLANNER_RESPONSE', source='MODEL', status='DONE',
                 content='COMPLETE', thinking='not part of the response'),
        ]
        log.write_text('\n'.join(map(json.dumps,events)), encoding='utf8')
        self.assertEqual(bridge.plugin_reply(dict(session=row,tag='[test-run]')), 'COMPLETE')
        self.assertIsNone(bridge.plugin_reply(dict(session=row,tag='[stale]')))

    def test_retry_checks_only(self):
        row,=bridge.agy_index('')
        q=dict(session=row,version=row['version'],prompt='instruction')
        with patch.object(bridge,'exe',return_value='agy'),patch.object(bridge.time,'sleep'),patch.object(bridge,'agy_auth',side_effect=[None,True,True]),patch.object(bridge,'invoke',side_effect=[RuntimeError('connection reset'),self.uid+' idle',RuntimeError('network error')]) as invoke:
            with self.assertRaisesRegex(RuntimeError,'agyDelivery'):bridge.run(q)
            self.assertEqual(sum('--conversation' in call[0][0] for call in invoke.call_args_list),1)
        with patch.object(bridge,'exe',return_value='agy'),patch.object(bridge.time,'sleep'),patch.object(bridge,'agy_auth',return_value=False) as auth:
            with self.assertRaisesRegex(RuntimeError,'agyLogin'):bridge.run(q)
            self.assertEqual(auth.call_count,1)

    def test_stale_summary_and_late_delivery(self):
        log=self.root/'brain'/self.uid/'.system_generated/logs/transcript.jsonl'
        log.parent.mkdir(parents=True)
        key='e'*32
        events=[dict(type='USER_INPUT',content='[Cat Relay '+key+'] task'),dict(type='PLANNER_RESPONSE',step_index=1,source='MODEL',status='DONE',content='BLOCKED\nMissing task')]
        log.write_text('\n'.join(map(json.dumps,events)),encoding='utf8')
        self.assertIsNone(bridge.final_step(self.root,self.uid,3))
        self.assertEqual(bridge.final_step(self.root,self.uid,2),'blocked')
        row,=bridge.agy_index('')
        q=dict(op='run',session=row,requestId=key,prompt='task')
        with patch.object(bridge,'run',side_effect=RuntimeError('agyDelivery')) as run:
            with self.assertRaisesRegex(RuntimeError,'agyDelivery'):bridge.receipt(q)
            self.assertEqual(bridge.receipt(dict(q,op='receipt'))['answer'],'BLOCKED\nMissing task')
            log.write_text(log.read_text('utf8').replace(key,'other'),encoding='utf8')
            self.assertEqual(bridge.receipt(dict(q,op='receipt'))['status'],'checkingAgy')
            self.assertEqual(run.call_count,1)

    def test_paginated_fallback(self):
        q=dict(version='1',session=dict(engine='codex',kind='cli',cwd=str(self.project),id=self.uid),prompt='test')
        calls=[]
        def send(args,**kw):
            calls.append(args[0])
            if args[0]=='old':
                return bridge.subprocess.CompletedProcess(args,1,stderr=b'thread/resume failed: paginated_threads is not supported yet')
            Path(args[args.index('-o')+1]).write_text('done',encoding='utf8')
            return bridge.subprocess.CompletedProcess(args,0)
        idle=dict(status='idle',version='1')
        with patch.object(bridge,'exe',lambda name,ext=False:'new' if ext else 'old'),patch.object(bridge.subprocess,'run',send),patch.object(bridge,'check',return_value=idle) as check:
            self.assertEqual(bridge.run(q),'done')
            self.assertEqual(calls,['old','new'])
            check.side_effect=[idle,dict(status='idle',version='2')]
            with self.assertRaisesRegex(RuntimeError,'changed'):bridge.run(q)
            self.assertEqual(calls,['old','new','old'])

    def test_invalid_id_is_rejected(self):
        with self.assertRaises(ValueError):
            bridge.check(dict(session=dict(id='../folder')))

    def test_plugin_resumes_in_original_profile(self):
        row, = bridge.agy_index('')
        calls=[]
        def invoke(args,cwd,*a):
            calls.append(args)
            self.assertEqual(cwd,str(self.project))
            if 'list' in args:return self.uid+' idle'
            return json.dumps(dict(conversation_id=self.uid,response='COMPLETE'))
        with patch.object(bridge,'exe',return_value='agy'),patch.object(bridge,'agy_auth',return_value=True),patch.object(bridge,'invoke',invoke):
            self.assertEqual(bridge.run(dict(session=row,version=row['version'],prompt='First')), 'COMPLETE')
        self.assertEqual(len(calls),2)
        self.assertTrue(all(x[1]=='--app_data_dir=antigravity' for x in calls))
        self.assertEqual(calls[-1][2:4],['--conversation',self.uid])

    def test_no_dispatch_on_profile_mismatch(self):
        row, = bridge.agy_index('')
        with patch.object(bridge,'exe',return_value='agy'),patch.object(bridge,'agy_auth',return_value=True),patch.object(bridge,'invoke',return_value='') as invoke:
            with self.assertRaisesRegex(RuntimeError,'wrongProfile'):
                bridge.run(dict(session=row,version=row['version'],prompt='First'))
            self.assertEqual(invoke.call_count,1)

    def test_wrong_reply_never_accepted(self):
        row, = bridge.agy_index('')
        wrong=json.dumps(dict(conversation_id='other',response='COMPLETE'))
        with patch.object(bridge,'exe',return_value='agy'),patch.object(bridge,'agy_auth',return_value=True),patch.object(bridge,'invoke',side_effect=[self.uid+' idle',wrong]) as invoke:
            with self.assertRaisesRegex(RuntimeError,'differentId'):
                bridge.run(dict(session=row,version=row['version'],prompt='First'))
            self.assertEqual(invoke.call_count,2)

    def test_proxy_is_scoped_to_agy(self):
        q=dict(op='run',session=dict(engine='agy'),agyPort=18081)
        env=bridge.proxy_environment(q)
        self.assertEqual(env['HTTPS_PROXY'],'http://127.0.0.1:18081')
        self.assertEqual(env['http_proxy'],env['HTTPS_PROXY'])
        self.assertEqual(bridge.proxy_environment(dict(q,session=dict(engine='codex'))),{})
        self.assertEqual(bridge.proxy_environment(dict(q,op='docs')), {})
        with self.assertRaises(ValueError):bridge.proxy_environment(dict(q,agyPort='other'))

    def test_long_plan_and_restore_conflict(self):
        plan=self.project/'PLAN.md'
        original=b'First goal\r\n'+b'abc'*14000
        plan.write_bytes(original)
        q=dict(folder=str(self.project),op='docs')
        before={k:v['hash'] for k,v in bridge.docs(q).items()}
        bridge.docs(dict(q,op='plan',plan='next stage',before=before))
        self.assertTrue(plan.read_bytes().startswith(original))
        self.assertTrue(plan.read_bytes().endswith(b'next stage\n'))
        version,=bridge.snapshot(dict(q,op='backups'))
        doc=bridge.snapshot(dict(q,op='backup',id=version['id']))
        restore=dict(q,op='restore',id=version['id'],before=doc['before'])
        plan.write_text('concurrent edit')
        with self.assertRaises(ValueError):bridge.snapshot(restore)
        self.assertEqual(plan.read_text(),'concurrent edit')
        restore['before']=bridge.snapshot(dict(q,op='backup',id=version['id']))['before']
        bridge.snapshot(restore)
        self.assertEqual(plan.read_bytes(),original)
        self.assertEqual(len(bridge.snapshot(dict(q,op='backups'))),2)

    def test_queue_matching(self):
        import hashlib
        s=dict(id='abc',cwd=str(self.home))
        log=self.home/'thread.jsonl'
        q=dict(session=s)
        data=dict(offset=0,messageHash=hashlib.sha256(b'test message').hexdigest())
        def append(**fields):
            with log.open('a',encoding='utf8') as f:f.write(json.dumps(dict(type='event_msg',payload=fields))+'\n')
        with patch.object(bridge,'codex_rows',return_value=[dict(cwd=s['cwd'],rollout=str(log))]):
            append(type='task_complete',turn_id='previous',last_agent_message='unrelated')
            self.assertFalse(bridge.queue_result(q,data)['started'])
            append(type='item_completed',thread_id='abc',turn_id='correct',item=dict(type='UserMessage',content=[dict(text='test message')]))
            append(type='task_complete',turn_id='wrong',last_agent_message='wrong')
            self.assertTrue(bridge.queue_result(q,data)['started'])
            append(type='task_complete',turn_id='correct',last_agent_message='answer')
            result=bridge.queue_result(q,data)
            self.assertEqual(result['answer'],'answer')
            self.assertEqual(result['version'],str(log.stat().st_size))
            append(type='task_started',turn_id='changed')
            with self.assertRaisesRegex(ValueError,'changed'):bridge.queue_result(q,data)

    def test_vscode_queue_message_tracks_start_event(self):
        import hashlib
        s=dict(id='abc',cwd=str(self.home))
        log=self.home/'thread.jsonl'
        msg='口令\n\n[Cat Relay '+('e'*32)+']'
        data=dict(offset=0,messageHash=hashlib.sha256(msg.encode()).hexdigest())
        def append(kind,**fields):
            with log.open('a',encoding='utf8') as f:f.write(json.dumps(dict(type='event_msg',payload=dict(type=kind,**fields)))+'\n')
        def read():return bridge.queue_result(dict(session=s),data)
        with patch.object(bridge,'codex_rows',return_value=[dict(cwd=s['cwd'],rollout=str(log))]):
            append('task_started',turn_id='other')
            append('user_message',message='口令')
            append('task_complete',turn_id='other',last_agent_message='wrong')
            self.assertFalse(read()['started'])
            append('task_started',turn_id='expected')
            append('user_message',message=msg)
            self.assertTrue(read()['started'])
            append('agent_message',message='progress')
            self.assertEqual(read()['status'],'queued')
            append('task_complete',turn_id='expected',last_agent_message='correct')
            self.assertEqual(read()['answer'],'correct')
            self.assertEqual(read()['version'],str(log.stat().st_size))

    def test_receipt_cannot_replay(self):
        s,=bridge.agy_index('')
        q=dict(session=s,op='run',requestId='c'*32,prompt='dispatch')
        with patch.object(bridge,'run',return_value='completed') as send:
            self.assertEqual(bridge.receipt(q),'completed')
            self.assertEqual(bridge.receipt(q),'completed')
            self.assertEqual(send.call_count,1)
            self.assertEqual(bridge.receipt(dict(q,op='receipt'))['status'],'done')
            with self.assertRaises(ValueError):bridge.receipt(dict(q,prompt='different'))
            with self.assertRaises(ValueError):bridge.receipt(dict(q,session=dict(s,id='other')))
            self.assertEqual(send.call_count,1)

    def test_log_state(self):
        file = self.home / 'fixture.jsonl'
        for event, expected in [('task_started', 'busy'),('task_complete', 'idle'),('turn_aborted', 'aborted')]:
            file.write_text(json.dumps(dict(type='event_msg',payload=dict(type=event))),encoding='utf8')
            self.assertEqual(bridge.state(file)[0],expected)

    def test_hook_two_turns_and_detach(self):
        import threading
        import time
        row, = bridge.agy_index('')
        log = self.root / 'brain' / self.uid / '.system_generated/logs/transcript.jsonl'
        log.parent.mkdir(parents=True)
        tag = '[CatRelay-' + 'a'*24 + ']'
        nxt = '[CatRelay-' + 'b'*24 + ']'
        def message(index, content):
            with log.open('a',encoding='utf8') as f:
                f.write(json.dumps(dict(step_index=index,type='PLANNER_RESPONSE',source='MODEL',status='DONE',content=content))+'\n')
        def exchange(action,marker=tag,**kw):
            return bridge.hook_exchange(dict(session=row,tag=marker,action=action,**kw))
        event=dict(hookEventName='Stop',conversationId=self.uid,lastUserInput=tag,transcriptPath=str(log))
        self.assertTrue(exchange('arm'))
        self.assertEqual(bridge.handle_stop(dict(event,lastUserInput='unrelated')), {})
        outputs=[]
        def run_hook(marker):
            worker=threading.Thread(target=lambda:outputs.append(bridge.handle_stop(event,wait=15)))
            worker.start()
            for _ in range(100):
                if exchange('fetch',marker):break
                time.sleep(.025)
            return worker
        message(1,'PLAN\nwrite one line')
        worker=run_hook(tag)
        self.assertEqual(exchange('fetch'),'PLAN\nwrite one line')
        self.assertTrue(exchange('send',next=nxt,prompt='review'))
        worker.join()
        self.assertEqual(outputs[0],dict(decision='continue',reason=nxt+'\nreview'))
        message(2,'COMPLETE')
        event['continuationActive']=True
        worker=run_hook(nxt)
        self.assertEqual(exchange('fetch',nxt),'COMPLETE')
        self.assertTrue(exchange('close',nxt))
        worker.join()
        self.assertEqual(outputs[1],{})
        self.assertFalse(exchange('fetch',nxt))

    def test_hook_settings_preserve_other_entries(self):
        prefs=self.project/'.agents'/'hooks.json'
        prefs.parent.mkdir()
        prefs.write_text('{"existing":{}}',encoding='utf8')
        bridge.configure_hook(self.project,False)
        self.assertEqual(set(json.loads(prefs.read_text('utf8'))),{'existing','cat-relay-stop-v1'})
        bridge.configure_hook(self.project,True)
        self.assertEqual(json.loads(prefs.read_text('utf8')),{'existing':{}})
