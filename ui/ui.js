const $ = (id) => document.getElementById(id),
  token = location.hash.slice(1) || sessionStorage.getItem('relay')
sessionStorage.setItem('relay', token)
history.replaceState(null, '', '/')
const pluginA = () => ['antigravity', 'antigravity-ide'].includes(bound.A?.store)
const desk = Number(sessionStorage.getItem('desk') || 1)
let appVersion
const words = {
  privacy: '隐藏隐私信息|Hide private info',
  exitPrivacy: '恢复显示|Show details',
  privacyNotice: '已隐藏会话、主机、路径和消息。隐藏信息不会暂停接力。|Chats, hosts, paths and messages are hidden. This does not pause the relay.',
  reloadModels: '刷新列表|Refresh list',
  suggested: '推荐|Suggested',
  suggesting: '正在分析两条会话…|Checking both chats…',
  adoptSuggestion: '采用建议|Apply',
  suggestedCount: '按要求中的轮数设置。|Uses the requested round count.',
  whyGame: '轮流接话，双方各说一次算一轮。|Take turns, with one reply per side per round.',
  whyTalk: '适合先交换想法，再整理共识。|Exchange ideas and summarize points of agreement.',
  whyReview: '先检查和修复，再复查结果。|Check for issues, fix them, then verify.',
  whyBuild: '适合分步实现、验证和调整。|Allow time to implement, verify and refine.',
  whySimple: '任务类型暂不明确，可先由橘子规划。|The task is unclear. Start with a plan.',
  suggestImport: '规则在奶盖的会话里，可先点下方「从奶盖带入」。|Preview Mochi’s request below to include the rules.',
  modeHelp: '模式说明|Mode guide',
  mentorTip: '做项目、写代码|Projects and code',
  reviewTip: '检查并修正已有成果|Check existing work',
  discussTip: '聊天、接龙、轮流回答|Chat and turn-taking',
  customTip: '自己定义分工|Define both roles',
  mentorInfo: '橘子创建或更新 PLAN.md，奶盖执行并写 PROGRESS.md，橘子验收。|Marmalade writes PLAN.md, Mochi works and updates PROGRESS.md, then Marmalade checks.',
  reviewInfo: '橘子先找问题，奶盖按计划修复。会更新计划和进度文件。|Marmalade finds defects and Mochi fixes them. Both planning files are updated.',
  discussInfo: '接龙选这个。橘子和奶盖轮流发言，不写计划或进度文件。|Use this for games. Marmalade and Mochi take turns without planning files.',
  customInfo: '分别填写橘子和奶盖的要求，仍按计划、执行、验收流程工作。|Add instructions for each side within the same plan, work and review cycle.',
  useB: '从奶盖带入最近的要求（仅预览）|Preview Mochi’s latest request',
  useBHint: '已填入目标，请核对后再接管。接管会把目标发给双方。|Review the goal before takeover. Both chats will receive it.',
  noRequest: '找不到奶盖的要求，请在本次目标中填写。|No request found. Enter a goal manually.',
  requestLong: '奶盖的要求较长，请在本次目标填写摘要。|Mochi’s request is long. Enter a shorter goal.',
  model: '模型|Model',
  applyModel: '应用到本次接管|Apply for this run',
  modelId: '手动输入模型 ID|Enter model ID',
  modelDefault: '沿用会话设置|Session default',
  modelNote: '接管时使用所选模型。原会话可能记住这次选择。|Relay turns use this model. The session may remember your choice.',
  modelLoading: '正在读取可用模型…|Loading models…',
  modelEmpty: '未读取到模型列表，可手动填写模型 ID。|List unavailable. Enter a model ID manually.',
  modelLocked: 'Codex 插件正在占用这个会话。队列只能沿用原模型。请在插件中切换，或关闭该会话后重新选择模型。|Codex owns this chat. Queued messages use its current model. Change it in the plugin or close the chat and select again.',
  badModel: '请填写有效的模型 ID。|Enter a valid model ID.',
  netTitle: 'Antigravity 网络设置|Antigravity network',
  netHelp:
    '自动检测服务器环境和当前账号的 agy 进程，仅测试本机回环 HTTP 代理。请只使用你信任的代理。|Detect loopback HTTP proxies from SSH and your running agy processes. Only use proxies you trust.',
  netMode: '连接方式|Connection',
  inheritMode: '跟随 SSH 环境|Use SSH environment',
  directMode: '服务器直连|Direct from server',
  remoteMode: '服务器已有代理|Existing server proxy',
  tunnelMode: '通过 SSH 使用本机代理|Local proxy via SSH',
  inheritTip:
    '恢复默认时会清除本主机的代理选择，即使测试未通过。|Reset this host to SSH defaults even if the test fails.',
  directTip:
    '仅本次启动的 Antigravity 忽略代理变量。|Ignore proxy variables for Antigravity launched by Cat Relay.',
  remoteTip: '填写服务器上正在监听的 HTTP 代理端口。|Enter the existing HTTP proxy port on the server.',
  tunnelTip:
    '填写本机 HTTP 代理端口和服务器空闲端口。每次连接时临时转发，仅在可信服务器上使用。|Choose your local HTTP proxy and a free server port. Forwarded per connection. Use only on trusted servers.',
  localPort: '本机端口|Local port',
  remotePort: '服务器端口|Server port',
  netTest: '测试连接|Test connection',
  netSave: '保存并重试验证|Save and recheck',
  netExport: '导出脱敏诊断报告|Export sanitized diagnostics',
  detect: '重新检测|Detect again',
  noPorts: '未发现可检测的代理，可手动设置。|No proxy detected. Configure one below.',
  adopt: '使用此代理并重试验证|Use proxy and recheck',
  ok: '验证服务可达|Auth service reachable',
  networkTimeout: '验证服务连接超时，请换用可用代理。|Connection timed out. Try another proxy.',
  networkUnavailable:
    '无法连接验证服务，请检查代理和 DNS。|Cannot reach auth service. Check proxy and DNS.',
  tlsFailed: '证书验证失败，请检查代理及服务器时间。|TLS check failed. Check proxy and server clock.',
  httpFailed: '验证服务响应异常，请检查代理。|Unexpected HTTP response. Check the proxy.',
  badRoute: '请检查 network.json 或旧版代理配置。|Check network.json or legacy proxy settings.',
  unsupportedProxy:
    '无法测试该环境代理，请手动指定 HTTP 代理。|Cannot test this environment proxy. Specify an HTTP proxy.',
  sshFailed: '服务器检测失败，请检查 SSH 连接和 Python。|Server check failed. Check SSH and Python.',
  tunnelFailed:
    '转发失败，请换一个空闲的服务器端口，并检查 SSH 是否允许转发。|Forwarding failed. Try a free server port and check SSH forwarding permissions.',
  netSaved: '已保存。|Saved.',
  rechecking: '已保存，正在重新验证登录…|Saved. Checking login…',
  verified: '登录验证成功，未发送消息。|Login verified. No message sent.',
  savedFail: '已保存，刷新会话失败。|Saved. Session refresh failed.',
  repairNet: '无法验证登录，检查网络|Unable to verify login. Check network',
  foundNet: '发现可用代理，点击查看|Working proxy detected. Review',

  updates: '版本更新|Updates',
  repo: '可信的 GitHub 仓库（留空关闭）|Trusted GitHub repository (empty to disable)',
  autoCheck: '启动时自动检查新版本|Check for releases on startup',
  checkUpdate: '保存并检查|Save and check',
  updateSource: '请填写 owner/repo 格式的仓库名。|Enter a repository as owner/repo.',
  updateFailed: '无法获取版本，请核对仓库和网络。|Check the release source and your connection.',
  upToDate: '未发现更新版本|No newer releases found',
  updatesOff: '已关闭检查|Checks disabled',
  availableUpdate: '发现新版本，请在设置中查看。|Update available in Settings.',
  welcome: '第一次接力|Your first relay',
  firstSteps:
    '先检查环境。为橘子和奶盖各选一个已有对话。远程项目先选择 SSH 主机，再点「连接并刷新」。核对奶盖的工作目录后，建议先试 1 轮。|Check the runtime and pick two existing chats. For a remote project, choose the SSH host and connect first. Check Mochi’s folder and start with one round.',
  inspect: '检查环境|Check setup',
  dismiss: '知道了|Got it',
  limits: '时间与停止条件|Time and stop conditions',
  minutes: '最长分钟数（0 不限）|Minutes (0 unlimited)',
  stall: '连续近似计划上限|Similar plan limit',
  goal: '本次目标（可选）|Goal for this run (optional)',
  goalPlaceholder:
    '留空沿用未完成的任务，换任务请写在这里|Leave blank to continue unfinished work, or enter a new goal',
  needGoal:
    '橘子的旧任务已结束或在等补充。尚未发送。规则只告诉了奶盖？点「从奶盖带入」，接龙请选讨论模式。|Marmalade finished or needs input. Nothing sent. If Mochi has the rules, import them above. Choose Discussion for games.',
  tryDiscussion: '填入讨论示例（不发送）|Fill discussion example only',
  exampleDiscussion:
    '两人轮流背九九乘法表。从一一得一开始，每人每次只说下一句，不使用工具，不读写文件。|Take turns reciting multiplication facts starting with 1 × 1 = 1. One fact per turn. Do not use tools or read or edit files.',
  listNetwork:
    '读取反重力会话列表时网络中断，重试后仍失败。当前指令尚未发送，可恢复网络后继续。|Could not list Antigravity chats after retries. This instruction was not sent. Resume after reconnecting.',
  agyDelivery:
    '发送或等待反重力回复时网络中断，无法确认是否已送达。请检查原对话，避免重复派单。|Connection lost during dispatch or reply. Delivery is unconfirmed. Check the original thread before starting again.',
  checkingAgy:
    '正在核对反重力原会话，不重复发送|Checking the original Antigravity chat without resending',
  retryCheck: '重新检查并继续|Recheck and resume',
  currentProxy: '当前代理，点击检查连接|Current proxy · check connection',
  budgetNote:
    '时限包括暂停时间。到点后不再派单，已开始的任务仍可完成。验收条件由导师判断。|Includes paused time. The limit stops new work, not active tasks. The mentor evaluates the criteria.',
  budget: '已达时间上限，停止派单|Time limit reached',
  stalled: '计划持续雷同，请核对进展|Plans look too similar. Check progress.',
  storageError: '无法保存接力记录，请检查磁盘。|Cannot save the relay. Check free space.',
  sentA: '发给橘子的指令|Prompt for Marmalade',
  sentB: '发给奶盖的指令|Prompt for Mochi',
  quota:
    '模型额度不足或请求过于频繁，请稍后检查原对话。|Quota or rate limit reached. Check the original chat.',
  permission: '缺少权限，请在原客户端核对授权请求。|Check permissions in the original client.',
  timedOut: '等待超时，请核对原会话。|Timed out. Check the original chat.',
  loginRequired: '登录已失效，请重新登录后刷新。|Sign in again and refresh.',
  authNetwork:
    '暂时无法验证登录。请检查代理或网络，再刷新。|Cannot verify the account. Check connectivity or the proxy and refresh.',
  uncertain: '无法确认上一条消息是否执行，未重复发送。|Dispatch unconfirmed. No duplicate was sent.',
  reconciling: '正在核对上一次派单，不重复发送|Checking the last dispatch without resending',
  collected: '已从执行端取回上次回复|Recovered the saved reply',
  interrupted: '上次接力需要核对|Check the interrupted relay',
  resumeInfo:
    '继续时会核对会话、文件和上次回复。无法确认时不会重发。若已在原对话核实，可结束记录后重新接管。|Resume checks sessions, files and saved replies. Unconfirmed messages are never resent. Check the original chats before closing this run.',
  recover: '核对并继续|Check and resume',
  codexOutdated:
    'Codex 版本不支持此会话，消息未发出。请升级服务器上的 Codex CLI 或 VS Code 插件后继续。|This session requires a newer Codex. Nothing sent. Update the CLI or VS Code extension on this host and resume.',
  writerBusy:
    'Codex 正被其他窗口占用，消息未发出。请更新 Codex 插件，或关闭占用该对话的窗口后再继续。|Codex has a writer lock. Nothing sent. Update the extension or close the window holding the thread, then resume.',
  writerRetry:
    '已确认旧版未能发送，正在重新核对原会话。|The previous send was rejected. Checking the original thread.',
  retryWriter: '继续转发到原会话|Resume forwarding',
  queued: '消息已排队，等待原 Codex 会话接收|Queued for the original Codex thread',
  queueUnknown: '正在确认 Codex 是否收到消息，不会重发|Checking Codex delivery without resending',
  queueWorking: '原 Codex 会话已接收，等待回复|Received by Codex, waiting for reply',
  queueWaiting:
    '尚未取到回复。请打开原 Codex 对话，检查队列和审批提示。继续时只查回复，不重发。|Open the original Codex thread and check queued messages and approvals. Resume only checks for a reply.',
  queueAborted:
    'Codex 已中断或没有返回内容。请核实原会话。|Codex stopped or gave no reply. Check the original thread.',
  queueTooLong:
    '消息超过队列长度限制。请关闭占用原会话的窗口，再接管。|Message too long for the queue. Close the window holding this thread before taking over.',
  checkReply: '检查原会话回复|Check for reply',
  previousDiscussion: '已读取橘子的最新回复|Read Marmalade’s latest reply',
  noPreviousDiscussion:
    '没有找到橘子的最新完整回复，请选择让橘子先发言。|No recent reply found. Choose Marmalade first.',
  autoDiscuss: '自动 · 优先转发橘子的最新回复给奶盖|Auto · forward Marmalade’s latest reply first',
  previousDiscuss: '只从橘子的最新回复继续|Require Marmalade’s latest reply',
  reviewerDiscuss: '让橘子先发言|Marmalade speaks first',
  workerDiscuss: '让奶盖先发言|Mochi speaks first',
  waitDiscuss: '等奶盖空闲后，由橘子先发言|Wait for Mochi, then Marmalade speaks',
  fromReply:
    '读取橘子已有的回复并转发给奶盖，之后双方轮流回复。|Forward Marmalade’s existing reply to Mochi, then alternate.',
  fallbackA: '没有可读回复时，让橘子先发言。|If unavailable, ask Marmalade to speak first.',
  pluginRefresh:
    '反重力窗口可能延迟刷新。请在「协作动态」中查看实际回复，避免重复发送。|Antigravity may not refresh live. Check the relay activity before resending.',
  queueNotice:
    '原会话被占用时会使用 Codex 队列，沿用原会话的权限和审批设置。|If busy, Codex queue uses the original thread’s permissions and approvals.',
  recovered: '从上次进度继续|Resuming from checkpoint',
  acknowledge: '已核对，结束记录|Close reviewed run',
  ackQuestion:
    '已确认原会话没有仍在执行的任务？关闭后不能从此记录继续。|Have you checked that neither session is active? Closing this run ends recovery.',
  history: '历史|History',
  runs: '最近 10 次接力|Last 10 runs',
  backups: '计划备份|Plan backups',
  noRecords: '暂无记录|No records yet',
  restore: '恢复此版本|Restore version',
  forget: '删除这次记录|Delete run record',
  confirmForget: '永久删除这次接力的本地记录？|Delete this local run record permanently?',
  restoreCheck:
    '将先备份当前 PLAN.md，再替换为所选版本。不会修改进度或代码。继续吗？|Back up PLAN.md and replace it with this version? Code and progress stay unchanged.',
  restored: '已恢复计划|Plan restored',
  elapsed: '耗时|Elapsed',
  login: '登录 Antigravity|Sign in to Antigravity',
  authorize: '打开 Google 授权页面 ↗|Open Google sign-in ↗',
  finishLogin: '完成登录|Finish sign-in',
  loginManual:
    '无法完成登录，请使用提示中的终端命令。|Could not sign in. Use the terminal command shown.',
  badCallback:
    '请粘贴本次授权后含 code= 和 state= 的完整回调网址。|Paste this attempt’s complete callback URL containing code= and state=.',
  loginPrivacy:
    '仅在浏览器中登录。网址交给正在等待的 agy，不存入历史。|Sign in in your browser. The URL goes to the waiting agy process and is not saved to history.',
  reconnecting:
    'SSH 暂时断开，请检查网络和原会话。|SSH disconnected. Check your network and the original sessions.',

  options: '设置|Settings',
  project: '项目|Project',
  diagnosis: '环境检测|Environment',
  ginger: '橘色虎斑|Ginger',
  tux: '黑白|Tuxedo',
  snow: '雪白|Snow',
  mist: '蓝灰|Blue-grey',
  mocha: '奶咖|Mocha',
  proxyOffline:
    '代理拒绝连接，请检查端口或换用检测通过的代理。|Proxy refused connection. Check the port or choose a verified proxy.',
  badProxyPort: '请输入 1024 到 65535 的整数端口。|Enter a port number from 1024 to 65535.',
  noAgy:
    '请在会话所在的电脑或服务器上安装 Antigravity CLI（agy）。|Install the Antigravity CLI (agy) on the computer or server hosting the chat.',
  wrongProfile:
    '找不到原对话，已停止。请刷新会话，重新选择原对话。不会新建对话。|Original chat not found. Refresh and select it again. No new chat was created.',
  agyFailed:
    'Antigravity 未返回有效回复。请检查原对话及登录状态，确认消息是否已发送。|Antigravity returned no usable answer. Check the original chat and login before retrying.',
  occupied:
    '该会话或执行目录正在另一个项目使用。|Session or worker folder is in use by another project.',
  previous: '采用橘子最新的 PLAN 回复|Use Marmalade’s latest PLAN reply',
  assist:
    '点「接管」后，首条消息和后续回复都会自动发送。任务完成或达到轮数上限后停止。|Take over sends the first message automatically. Both chats continue until done or the round limit is reached.',
  cost: '会消耗账号额度，请勿同时在原对话发消息。|Uses your accounts’ quotas. Avoid simultaneous requests in these chats.',
  loginReturn:
    '授权后，将含 code= 的完整回调网址粘回原终端。请勿分享该网址。|After authorization, paste the full URL containing code= into the waiting terminal. Keep it private.',
  loginHere:
    '请先在以下位置登录 Antigravity，登录后点击「刷新会话」。|Sign in to Antigravity here, then click Refresh.',
  noTranscript: '该对话没有可读取的插件记录。|No readable plugin transcript.',
  noPrevious:
    '橘子的最后一条回复需要以单独一行 PLAN 开头。|Marmalade’s latest reply must start with PLAN on its own line.',
  timeout: '等待回复超时|Reply timed out',
  proxy: '派单时通过本机代理联网|Use local proxy during dispatch',
  agyLogin:
    'Antigravity 尚未登录或登录已过期。请在会话所在机器上登录 agy，再刷新会话。|Sign in to agy on the chat host and refresh the sessions.',
  differentId:
    'Antigravity 返回不同 ID，已停止。|Antigravity returned a different conversation ID. Stopped.',
  signIn: '需登录|Sign in',
  brand: '猫猫接力|Cat Relay',
  refresh: '↻ 刷新会话|↻ Refresh',
  workbench: '接力工作台|Session desk',
  orange: '橘子|Marmalade',
  milk: '奶盖|Mochi',
  mentorA: '规划与验收|Mentor',
  workerB: '执行与汇报|Worker',
  settings: '托管设置|Relay settings',
  mode: '协作模式|Mode',
  limitInput: '最多执行轮数|Round limit',
  from: '从哪里继续|Continue from',
  more: '语言与补充说明|Language and instructions',
  communication: '对话语言|Conversation',
  documents: '文档语言|Documents',
  notes: '补充说明（可选）|Instructions (optional)',
  confirm:
    '我已确认状态未知或中断的会话空闲，并核对了绑定 ID。|I verified unknown or interrupted sessions are idle and checked the IDs.',
  preview: '预览|Preview',
  previewTitle: '接管流程预览|Handoff preview',
  go: '接管|Take over',
  stop: '停止并保留进度|Stop and save',
  savedStop:
    '已停止后续派单。点击「核对并继续」从原进度恢复，或结束记录后重新接管。|Dispatch stopped. Check and resume from the saved step, or close this run to release it.',
  pause: '暂停派单|Pause',
  resume: '继续派单|Resume',
  events: '协作动态|Activity',
  footer: '本地运行  ·  续接已有会话|Local service  ·  Existing sessions only',
  scan: '连接并刷新|Connect',
  manual: '手动绑定 Antigravity 会话|Attach Antigravity by ID',
  bind: '绑定已有会话|Bind session',
  back: '返回|Back',
  explain:
    '将使用两端已有账号和额度。请勿同时操作原会话。停止后保留进度，已发出的任务会继续执行。|Uses existing accounts and quotas. Avoid typing into attached sessions. Stopping saves progress. Dispatched tasks may still run.',
  ready: '待命中|Ready',
  waiting: '等待当前任务结束|Waiting for current work',
  planning: '导师审查中|Reviewing',
  speakingA: '橘子发言中|Marmalade is replying',
  speakingB: '奶盖发言中|Mochi is replying',
  working: '执行中|Working',
  checking: '检查已有会话|Checking sessions',
  finished: '本次接力结束|Relay finished',
  attention: '需要处理|Attention needed',
  paused: '已暂停派单|Paused',
  resumed: '已恢复派单|Resumed',
  stopping: '正在停止，等待当前操作结束|Stopping after the current operation',
  stopped: '已停止|Stopped',
  retry: '连接异常，重试只读请求|Retrying read after connection error',
  complete: '已确认完成|Completion confirmed',
  limit: '已达轮次上限|Round limit reached',
  aReply: '橘子回复|Marmalade’s reply',
  bReply: '奶盖回复|Mochi’s reply',
  saved: '已更新执行端 PLAN.md|Worker PLAN.md updated',
  mentor: '导师模式|Mentoring',
  review: '审查模式|Review',
  discuss: '讨论模式|Discussion',
  custom: '自定义指令|Custom instructions',
  auto: '自动 · 等待空闲后先验收|Auto · wait until idle, then review',
  wait: '等员工当前任务结束后验收|Wait for worker, then review',
  reviewer: '导师先检查进度|Review progress first',
  worker: '直接继续现有计划|Continue existing plan',
  follow: '保持原语言|Keep current language',
  zh: '中文|中文',
  en: 'English|English',
  idle: '空闲|Idle',
  busy: '正在工作|Busy',
  aborted: '已中断|Interrupted',
  missing: '日志不可用|Log unavailable',
  unknown: '状态未知|Unknown status',
  workspace: '工作区记录|Workspace record',
  desktop: '桌面端|Desktop',
  vscode: 'VS Code|VS Code',
  cli: 'CLI|CLI',
  local: '本机|Local',
  choose: '选择会话|Choose',
  change: '更换|Change',
  notBound: '尚未连接|Not attached',
  find: '查找标题、ID、模型、目录或来源|Filter by title, ID, model, folder or source',
  all: '全部工作区|All workspaces',
  none: '未发现匹配的会话|No matching sessions',
  count: '条会话|sessions',
  hostCount: '个 SSH 主机|SSH hosts',
  hint: '从你们上次停下的地方继续|Pick up where you left off',
  help: '选择两个已有会话。系统先检查当前状态，正在运行的任务可以自然结束。|Choose two existing sessions. The relay waits for detected work to finish.',
  round: '轮次|Round',
  load: '读取中…|Loading…',
  select: '请先选择两个不同的已有会话|Select two different existing sessions first',
  same: '不能接管同一个会话两次|Choose different sessions',
  changed: '会话或文件已变动，请检查后重新接管|Session or files changed. Check before reattaching.',
  unchanged: '进度未更新或计划被改动，已停止派单|No progress update or plan changed. Dispatch stopped.',
  repeat: '计划重复，暂停迭代|Repeated plan. Iteration stopped.',
  noPlan: '执行端没有可用的 PLAN.md|No PLAN.md on the worker',
  format: '导师回复格式无法识别，未写入计划|Unrecognized reply. Plan left unchanged.',
  empty: '客户端没有返回结果|Empty client reply',
  invalid: '请检查参数和轮次（1–50）|Check settings and round limit (1–50)',
  unverified:
    '请先确认状态未知或中断的会话已经空闲|Confirm that interrupted or unknown sessions are idle first',
  refreshNeeded: '请重新连接相应主机并选择会话|Reconnect and select sessions',
  transfer:
    '以奶盖的目录为准。PLAN.md 与 PROGRESS.md 各末 4200 字符会发给橘子。计划更新前备份到 .ai-relay-history。|Mochi owns the files. Marmalade receives the last 4,200 characters of each document. Plans are backed up in .ai-relay-history.',
  dialogue:
    '两端互传回复，不自动写入计划。|Replies are forwarded between sessions without automatic plan writes.',
  noFile: '文件尚不存在|File not created yet',
  notInstalled: '未检测到|not detected',
  unavailable: '没有识别到可用 CLI|Required CLI unavailable',
  badId: '请填写完整 UUID 和工作目录|Enter a complete UUID and working directory',
  only: '仅显示此目录及其子目录|Show this folder and descendants',
  manualHint: '已安装 agy 时可用完整 ID 续接。|Use a full ID if agy is installed.',
  loaded: '会话已刷新|Sessions refreshed',
  offline: '本地服务已断开，请重新打开应用。|Service disconnected. Reopen the app.',
  noNotes: '请填写两端的自定义指令|Enter both custom instructions',
  statusText: '上次记录|Last recorded',
  active: '已打开|Open',
  con: '连接|Connect',
  confirmWait: '等待模式需要可识别状态的执行会话|Wait mode requires a worker session with a known state',
  tail: '仅显示文件末尾 32000 字符|Showing the last 32,000 characters',
}
let proxy = null,
  lang = localStorage.getItem('lang') || 'zh',
  state = { phase: 'ready', logs: [], round: 0 },
  hosts = [],
  cache = new Map(),
  side = 'A',
  bound = { A: null, B: null },
  tab = 'events',
  seq = 0,
  prefs = {},
  pending = false
const t = (k) => (Object.hasOwn(words, k) ? words[k].split('|')[lang === 'en' ? 1 : 0] || k : k)
const catName = (key) => t(key === 'A' ? 'orange' : 'milk')
function privacyLabel() {
  const active = document.body.classList.contains('private')
  $('privacy').textContent = t(active ? 'exitPrivacy' : 'privacy')
  $('privacy').setAttribute('aria-pressed', String(active))
}
$('privacy').onclick = () => {
  document.body.classList.toggle('private')
  privacyLabel()
  window.scrollTo(0, 0)
}
const el = (tag, text, cls) => {
  let e = document.createElement(tag)
  e.textContent = text
  if (cls) e.className = cls
  return e
}
const opt = (label, id) => new Option(label, id)
const hostName = (h) => (h ? 'SSH · ' + h : t('local'))
const engine = (s) => (s.engine === 'agy' ? 'Antigravity' : 'Codex')
const src = (s) => engine(s) + ' · ' + t(s.kind)
const identity = (s) => s.host + '/' + s.engine + '/' + s.id
const lines = (...args) => args.filter(Boolean).join('  ·  ')
async function api(op, data = {}) {
  let r = await fetch('/api', {
    method: 'POST',
    headers: { Authorization: token, 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...data, op, desk }),
  })
  let v = await r.json()
  if (!r.ok) throw Error(v.error || 'offline')
  return v.data
}
let timer
function toast(message) {
  let e = $('toast')
  e.hidden = false
  e.textContent = t(message)
  clearTimeout(timer)
  timer = setTimeout(() => (e.hidden = true), 5500)
}
function setOptions(id, ids) {
  let e = $(id),
    v = e.value
  e.replaceChildren(...ids.map((k) => opt(t(k), k)))
  if (ids.includes(v)) e.value = v
}
function drawDesks() {
  const entries = Array.from({ length: 8 }, (_, i) => {
    const s = state.desks?.find((d) => d.desk === i + 1)
    return opt(
      t('project') +
        ' ' +
        (i + 1) +
        (s?.live ? (s.paused ? ' Ⅱ' : ' ●') : s?.phase === 'attention' ? ' !' : ''),
      i + 1,
    )
  })
  $('desk').replaceChildren(...entries)
  $('desk').value = desk
}
$('desk').onchange = () => {
  sessionStorage.setItem('desk', $('desk').value)
  location.reload()
}
$('done').onclick = () => $('preferences').close()
$('options').onclick = async () => {
  for (const k of ['A', 'B']) {
    const id = 'coat' + k
    setOptions(id, ['ginger', 'tux', 'snow', 'mist', 'mocha'])
    $(id).value = localStorage.getItem(id) || (k === 'A' ? 'ginger' : 'tux')
    $(id).onchange = () => {
      localStorage.setItem(id, $(id).value)
      window.redrawCats()
    }
  }
  $('preferences').showModal()
  await refreshHealth()
}
async function refreshHealth() {
  $('health').textContent = t('load')
  try {
    const r = await api('doctor')
    const values = [
      'Node.js  ' + r.node + ' · ' + r.platform,
      'Python  ' + (r.py || t('notInstalled')),
      'SSH  ' + (r.ssh || t('notInstalled')),
    ]
    for (const [h, data] of cache) {
      values.push(
        '',
        '[' + hostName(h) + ']  ' + (data.python || ''),
        'Codex  ' + (data.codex || t('notInstalled')),
        'agy CLI  ' +
          (data.agy || t('notInstalled')) +
          (data.agyAuth === false ? ' · ' + t('signIn') : ''),
      )
    }
    for (const [h, data] of cache)
      if (data.agyPort) values.push(hostName(h) + ' · agy · http://127.0.0.1:' + data.agyPort)
    for (const [h, data] of cache) {
      const plugin = data.rows.find((s) => ['antigravity', 'antigravity-ide'].includes(s.store))
      if (plugin)
        values.push(
          lines(
            hostName(h),
            'Antigravity',
            plugin.agyAuth === true ? '✓' : plugin.agyAuth === false ? t('signIn') : t('authNetwork'),
          ),
        )
    }
    $('health').textContent = values.join('\n')
  } catch (e) {
    $('health').textContent = e.message
  }
}
function translate() {
  document.documentElement.lang = lang
  privacyLabel()
  document.title = t('brand') + ' · AI Relay'
  document.querySelectorAll('[data-t]').forEach((e) => (e.textContent = t(e.dataset.t)))
  $('lang').textContent = lang === 'zh' ? 'EN' : '中文'
  setOptions('mode', ['mentor', 'review', 'discuss', 'custom'])
  setOptions('start', ['auto', 'wait', 'reviewer', 'worker'])
  for (const k of ['communication', 'documents']) setOptions(k, ['follow', 'zh', 'en'])
  setOptions('source', ['vscode', 'desktop', 'cli'])
  $('search').placeholder = t('find')
  $('goal').placeholder = t('goalPlaceholder')
  $('customA').placeholder = t('orange') + ' · ' + t('mentorA')
  $('customB').placeholder = t('milk') + ' · ' + t('workerB')
  draw()
  renderFeed()
}
function details(s) {
  const line = el('div', '', 'details')
  if (!s) {
    line.append(el('strong', t('notBound')), el('div', 'Desktop  /  VS Code  /  CLI', 'mono'))
    return line
  }
  const signedOut = s.agyAuth === false
  const tag = el(
    'span',
    signedOut ? t('signIn') : t(s.status),
    'tag ' + (signedOut ? 'unknown' : s.status),
  )
  const row = el('div', '')
  row.append(tag, document.createTextNode('  ' + lines(src(s), s.model)))
  line.append(row, el('strong', s.title || s.id), el('div', hostName(s.host) + '  ·  ' + s.cwd, 'mono'))
  line.title = [s.title, s.id, s.cwd, s.time ? new Date(s.time * 1000).toLocaleString() : ''].join('\n')
  return line
}

let netReport = {},
  netBusy = false
const agyOn = (h) => [bound.A, bound.B].find((s) => s?.engine === 'agy' && s.host === h)
function netFields() {
  const mode = $('netMode').value
  $('netLocalRow').hidden = mode !== 'tunnel'
  $('netRemoteRow').hidden = !['remote', 'tunnel'].includes(mode)
  $('netTip').textContent = t(mode + 'Tip')
  $('netResult').textContent = ''
}
function openNetwork(h) {
  $('netHost').replaceChildren(...hosts.map((x) => opt(x.name, x.name)))
  if (h) $('netHost').value = h
  $('netDialog').showModal()
  runNetwork('network')
}
async function runNetwork(op, port) {
  if (netBusy) return
  const host = $('netHost').value
  if (port) {
    $('netMode').value = 'remote'
    $('netRemote').value = port
    netFields()
  }
  const route = {
    mode: $('netMode').value,
    remotePort: Number($('netRemote').value),
    localPort: Number($('netLocal').value),
  }
  const result = $('netResult')
  const lock = (b) => {
    netBusy = b
    for (const e of $('netDialog').querySelectorAll('select,button,input')) e.disabled = b
  }
  lock(true)
  result.textContent = t('load')
  result.scrollIntoView({ block: 'nearest' })
  if (op === 'network') {
    $('netFound').replaceChildren()
    netReport = { version: appVersion }
  }
  try {
    const data = await api(op, { host, route })
    if (op === 'network') {
      $('netMode').value = data.route.mode
      $('netLocal').value = data.route.localPort || ''
      $('netRemote').value = data.route.remotePort || ''
      netFields()
      netReport.mode = data.route.mode
      netReport.discovery = data.error || 'ok'
      netReport.probes = data.routes.map((x) => x.result)
      if (data.error) result.textContent = t(data.error)
      else if (!data.routes.length) $('netFound').textContent = t('noPorts')
      for (const x of data.routes) {
        const row = el('div', '127.0.0.1:' + x.port + ' · ' + t(x.result))
        if (x.result === 'ok') {
          const btn = el('button', t('adopt'))
          btn.onclick = () => runNetwork('saveNetwork', x.port)
          row.append(btn)
        }
        $('netFound').append(row)
      }
      return
    }
    delete netReport.failure
    netReport.testMode = route.mode
    netReport.test = data.result
    result.textContent = t(data.result)
    if (!data.saved) return
    netReport.mode = route.mode
    catalogs.clear()
    result.textContent = t('rechecking')
    const picker = $('picker').open && $('host').value === host
    try {
      await scan(host, picker ? $('folder').value : hosts.find((x) => x.name === host)?.folders[0])
    } catch (e) {
      netReport.refresh = 'failed'
      result.textContent = t('savedFail') + ' ' + t(e.message)
      return
    }
    if (picker) list()
    if ($('preferences').open) refreshHealth()
    const info = cache.get(host),
      selected = agyOn(host)
    const active = selected
      ? info.rows.find((s) => identity(s) === identity(selected))
      : info.rows.find((s) => s.store === 'antigravity')
    const auth = active ? active.agyAuth : selected ? null : info.agyAuth
    netReport.refresh = !info.agy
      ? 'missing'
      : auth === true
        ? 'verified'
        : auth === false
          ? 'signedOut'
          : 'unknown'
    result.textContent =
      t('netSaved') +
      ' ' +
      t(!info.agy ? 'noAgy' : auth === true ? 'verified' : auth === false ? 'agyLogin' : 'authNetwork')
  } catch (e) {
    result.textContent = t(e.message)
    netReport.failure = ['busy', 'badProxyPort', 'badRoute'].includes(e.message) ? e.message : 'failed'
  } finally {
    lock(false)
    if (op === 'network') $('netDialog').scrollTop = 0
    else result.scrollIntoView({ block: 'nearest' })
  }
}
$('netClose').onclick = () => $('netDialog').close()
$('netDialog').oncancel = (e) => {
  if (netBusy) e.preventDefault()
}
$('netSettings').onclick = () => openNetwork([bound.A, bound.B].find((s) => s?.engine === 'agy')?.host)
$('netPicker').onclick = () => openNetwork($('host').value)
$('netHost').onchange = $('netDetect').onclick = () => runNetwork('network')
$('netMode').onchange = $('netLocal').oninput = $('netRemote').oninput = netFields
$('netSave').onclick = () => runNetwork('saveNetwork')
$('netTest').onclick = () => runNetwork('testNetwork')
$('netExport').onclick = () => {
  const d = cache.get($('netHost').value)
  const auth = {}
  for (const s of d?.rows || [])
    if (s.engine === 'agy') {
      const k = ['antigravity', 'antigravity-ide'].includes(s.store) ? s.store : 'cli'
      auth[k] = s.agyAuth === true ? 'verified' : s.agyAuth === false ? 'signedOut' : 'unknown'
    }
  const a = el('a', '')
  a.download = 'cat-relay-network.json'
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify({ ...netReport, auth }, null, 2)], { type: 'application/json' }),
  )
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}

function loginHint(s) {
  const profile = ['antigravity', 'antigravity-ide'].includes(s.store)
    ? ' --app_data_dir=' + s.store
    : ''
  const binary = cache.get(s.host)?.agy
  const cli = s.host && binary?.endsWith('/.gemini/bin/agy') ? '~/.gemini/bin/agy' : 'agy'
  if (cache.get(s.host)?.route?.mode === 'tunnel') return lines(hostName(s.host), t('agyLogin'))
  const port = cache.get(s.host)?.agyPort
  const prefix =
    s.host && Number.isInteger(port)
      ? 'HTTPS_PROXY=http://127.0.0.1:' + port + ' HTTP_PROXY=http://127.0.0.1:' + port + ' '
      : ''
  const command = prefix + cli + profile + ' login --no-browser'
  return t('loginHere') + '\n' + hostName(s.host) + '\n' + command + '\n' + t('loginReturn')
}
let goalProbe = 0,
  priorEnded = false
async function inspectPriorTask() {
  const request = ++goalProbe
  priorEnded = false
  if (
    !bound.B ||
    !pluginA() ||
    state.running ||
    state.recoverable ||
    !['complete', 'blocked'].includes(bound.A.outcome)
  )
    return
  try {
    const docs = await api('docs', { b: brief(bound.B) })
    if (request !== goalProbe) return
    priorEnded = ['PLAN.md', 'PROGRESS.md'].every((k) => !docs[k].text.trim())
    draw()
  } catch {}
}
const overrides = new Map()
const selection = (k) => bound[k] ? overrides.get(k + identity(bound[k])) || '' : ''
// Cache only model IDs in this window. Writer locks belong to individual threads.
const catalogs = new Map()
function catalogKey(s) {
  return JSON.stringify([s.host, s.engine, s.store || '', s.engine === 'codex' ? s.id : '',
    s.engine === 'agy' && $('proxy').checked])
}
function modelData(s, force = false) {
  const key = catalogKey(s)
  const old = catalogs.get(key)
  if (old?.pending) return old.pending
  if (!force && old?.until > Date.now()) return Promise.resolve(old.data)
  const entry = {}
  catalogs.set(key, entry)
  entry.pending = api('models', {session:brief(s),proxy:$('proxy').checked,force})
    .then(data => {
      entry.data = data
      entry.until = Date.now() + (data?.ids?.length ? 300000 : 10000)
      return data
    }).catch(() => null).finally(() => { entry.pending = null })
  return entry.pending
}
function warmModels(data) {
  const seen = new Set()
  for (const s of data.rows) {
    const key = catalogKey(s)
    if (s.engine === 'codex') {
      if (Array.isArray(data.codexModels)) catalogs.set(key, {
        data:{ids:data.codexModels, locked:s.modelLocked}, until:Date.now()+300000,
      })
      continue
    }
    if (!data.agy || s.agyAuth === false || seen.has(key)) continue
    seen.add(key)
    void modelData(s)
  }
}
let modelRequest = 0
async function chooseModel(k, force = false) {
  const s = bound[k], request = ++modelRequest
  const list = $('modelList')
  $('modelTitle').textContent = lines(catName(k), engine(s), s.model)
  $('modelNote').textContent = t('modelLoading')
  list.replaceChildren(opt(t('modelDefault'), ''))
  $('manualRow').hidden = true
  $('modelId').value = ''
  $('refreshModels').onclick = () => chooseModel(k, true)
  $('refreshModels').disabled = $('saveModel').disabled = list.disabled = true
  function fill(ids, locked, value) {
    list.replaceChildren(opt(t('modelDefault'),''))
    for (const id of new Set([...ids,selection(k)].filter(Boolean))) list.add(opt(id,id))
    if (!locked) list.add(opt(t('modelId'),'@'))
    list.value = locked ? '' : value
    list.disabled = !!locked
    $('manualRow').hidden = list.value !== '@'
  }
  if (s.engine === 'agy') fill([], false, selection(k))
  if (!$('models').open) $('models').showModal()
  list.onchange = () => { $('manualRow').hidden = list.value !== '@' }
  $('saveModel').disabled = s.engine !== 'agy'
  $('saveModel').onclick = () => {
    const id = list.value === '@' ? $('modelId').value.trim() : list.value
    if (list.value === '@' && !/^[a-zA-Z0-9][a-zA-Z0-9_.:/-]{0,119}$/.test(id)) {
      $('modelNote').textContent = t('badModel')
      return
    }
    if (!state.running && !state.recoverable && bound[k] && identity(bound[k]) === identity(s))
      overrides.set(k + identity(s),id)
    $('models').close()
    draw()
  }
  const data = await modelData(s, force)
  if (request !== modelRequest || !$('models').open) return
  $('refreshModels').disabled = $('saveModel').disabled = false
  const ids = data?.ids || []
  $('modelNote').textContent = data?.locked ? t('modelLocked') :
    (ids.length ? '' : t('modelEmpty') + ' ') + t('modelNote')
  fill(ids, data?.locked, s.engine === 'agy' ? list.value : selection(k))

}
$('cancelModel').onclick = () => $('models').close()
$('modeHelp').onclick = () => {
  $('modeInfo').hidden = !$('modeInfo').hidden
  $('modeHelp').setAttribute('aria-expanded',String(!$('modeInfo').hidden))
}
$('useB').onclick = async () => {
  const b = bound.B, a = bound.A
  if (!b || !a) return toast('select')
  const input = $('goal')
  if (input.value.trim()) return input.focus()
  $('useB').disabled = true
  try {
    const msg = await api('lastRequest',{session:brief(b)})
    if (bound.B !== b || bound.A !== a || input.value.trim() || pending || state.running || state.recoverable) return
    if (!msg) return toast('noRequest')
    const game = questionKind(msg) === 'game'
    if (game) {
      $('mode').value = 'discuss'
      $('start').value = 'reviewer'
    }
    input.value = game && /领导|员工|leader|employee/i.test(msg) ? (lang === 'zh' ? '橘子先出题，奶盖接话。奶盖收到的规则：' : 'Marmalade starts. Rules for Mochi: ') + msg : msg
    draw()
    renderFeed()
    input.focus()
    toast('useBHint')
  } catch(e) { toast(e.message) } finally { $('useB').disabled = false }
}
const suggestions = {
  game: ['discuss', 5, 'whyGame'],
  talk: ['discuss', 3, 'whyTalk'],
  build: ['mentor', 3, 'whyBuild'],
  review: ['review', 2, 'whyReview'],
  simple: ['mentor', 1, 'whySimple'],
}
let pairRequest = 0, hints = [], loadingHints = false
function questionKind(text) {
  if (/接龙|轮流|背九九|你说下一个|玩.{0,12}游戏|take turns|play a game|turn-taking/i.test(text) &&
      !/开发|实现|编写|写代码|build a|implement/i.test(text)) return 'game'
  if (/审查|审阅|验收|排查|检查|修复|纠错|找.{0,3}问题|\b(review|audit|debug|fix|inspect)\b/i.test(text)) return 'review'
  if (/实现|开发|搭建|重构|编写|部署|写.{0,5}代码|\b(implement|build|develop|refactor|deploy)\b/i.test(text)) return 'build'
  if (/讨论|辩论|头脑风暴|聊聊|交流|brainstorm|debate|discuss/i.test(text)) return 'talk'
  return ''
}
function recommendation() {
  const text = $('goal').value.trim() || $('notes').value.trim()
  const b = hints[1], a = hints[0]
  const primary = (b?.kind || b?.rounds) ? b : a
  const kind = text ? questionKind(text) : primary?.kind
  const [mode, fallback, reason] = suggestions[kind] || suggestions.simple
  const digits = text.match(/(?:^|[^\d.第-])([1-9]\d?)\s*(?:轮(?!流)|rounds?\b|turns?\b)/i)
  const cn = text.match(/(?:^|[^第零一二三四五六七八九十百两])([一二三四五六七八九两十])\s*轮(?!流)/)
  const count = text ? Number(digits?.[1]) || '零一二三四五六七八九十'.indexOf(cn?.[1].replace('两','二'))
    : primary?.rounds
  const explicit = count > 0 && count <= 50
  const limit = explicit ? count : fallback
  const fromB = !text && b?.kind === 'game'
  return {mode,limit,reason,explicit,fromB}
}
function showSuggestion() {
  const panel = $('suggestion')
  panel.hidden = !bound.A || !bound.B || identity(bound.A) === identity(bound.B) ||
    !!state.running || !!state.recoverable || pending
  if (panel.hidden) return
  const waiting = loadingHints && !$('goal').value.trim() && !$('notes').value.trim()
  const {mode,limit,reason,explicit,fromB} = recommendation()
  $('suggestTitle').textContent = waiting ? t('suggesting') :
    lines(t('suggested'),t(mode),lang === 'zh' ? limit+' 轮' : limit+(limit===1?' round':' rounds'))
  $('suggestWhy').textContent = waiting ? '' : t(reason) + (explicit ? ' '+t('suggestedCount') : '') +
    (fromB ? ' '+t('suggestImport') : '')
  $('adoptSuggestion').hidden = waiting
}
async function suggestPair() {
  const request = ++pairRequest
  const {A:a,B:b} = bound
  hints = []
  loadingHints = false
  if (!a || !b || identity(a) === identity(b) || state.running || state.recoverable) return
  loadingHints = true
  showSuggestion()
  let result
  try { result = await api('suggest',{a:brief(a),b:brief(b)}) } catch {}
  if (request !== pairRequest) return
  if (a !== bound.A || b !== bound.B) { loadingHints = false; return }
  loadingHints = false
  hints = Array.isArray(result) ? result : [a,b].map(s => ({kind:questionKind(s.title || '')}))
  showSuggestion()
}
$('adoptSuggestion').onclick = () => {
  const {mode,limit,fromB} = recommendation()
  $('mode').value = mode
  $('limit').value = limit
  if (mode === 'discuss' && $('start').value === 'auto' && ($('goal').value.trim() || fromB)) $('start').value = 'reviewer'
  draw()
  renderFeed()
  if (fromB) $('useB').focus()
}
function updateGoalHint() {
  $('useB').hidden = !bound.B || !bound.A || !!$('goal').value.trim() || !!state.running || !!state.recoverable
  showSuggestion()
  const savedStop =
    state.reason === 'needGoal' &&
    bound.A &&
    bound.B &&
    state.attached &&
    identity(state.attached.A) === identity(bound.A) &&
    identity(state.attached.B) === identity(bound.B)
  const discuss = $('mode').value === 'discuss'
  const needsHint = discuss
    ? ['auto', 'previous'].includes($('start').value) &&
      ['complete', 'blocked'].includes(bound.A?.outcome)
    : priorEnded && $('mode').value !== 'custom' && !['worker', 'previous'].includes($('start').value)
  $('goalHint').hidden = !!(
    state.running ||
    pending ||
    state.recoverable ||
    $('goal').value.trim() ||
    $('notes').value.trim() ||
    !(needsHint || (savedStop && $('start').value === 'auto' && $('mode').value !== 'custom'))
  )
}
$('goal').oninput = $('notes').oninput = () => {
  updateGoalHint()
  if ($('mode').value === 'discuss') {
    const fresh = $('goal').value.trim() || $('notes').value.trim()
    $('start').querySelector('option[value=auto]').textContent = t(fresh || !pluginA() ? 'reviewerDiscuss' : 'autoDiscuss')
    if (!state.logs.length && tab === 'events') feed()
  }
}
function draw() {
  const running = state.running || pending || state.recoverable
  updateGoalHint()
  $('recovery').hidden = !state.recoverable
  $('recover').disabled = pending || state.reason === 'budget'
  $('acknowledge').disabled = pending
  $('actions').hidden = !state.running
  $('pause').disabled = !!state.stopping
  $('stop').disabled = !!state.stopping
  $('stop').textContent = t(state.stopping ? 'stopping' : 'stop')
  const conflict =
    state.reason === 'writerBusy' || /already has an active writer/i.test(state.reason || '')
  $('resumeReason').textContent =
    state.reason === 'stopped'
      ? t('savedStop')
      : conflict
        ? t('writerBusy')
        : /paginated_threads is not supported yet/i.test(state.reason || '')
          ? t('codexOutdated')
          : t(state.reason || '')
  $('recover').textContent = t(
    conflict
      ? 'retryWriter'
      : ['queueWaiting', 'agyDelivery'].includes(state.reason)
        ? 'checkReply'
        : ['authNetwork', 'listNetwork', 'proxyOffline', 'tunnelFailed'].includes(state.reason)
          ? 'retryCheck'
          : 'recover',
  )
  const previous = pluginA()
  if (previous !== !!$('start').querySelector('option[value=previous]'))
    setOptions('start', ['auto', 'wait', 'reviewer', 'worker', ...(previous ? ['previous'] : [])])
  const mode = $('mode').value
  $('modeTip').textContent = t(mode+'Tip')
  $('modeInfo').replaceChildren(...['mentor','review','discuss','custom'].map(m =>
    el('p',t(m)+' · '+t(m+'Info'),mode === m ? 'current' : '')))
  const discussing = mode === 'discuss'
  for (const opt of $('start').options)
    opt.textContent = t(
      discussing
        ? opt.value === 'auto' && (!previous || $('goal').value.trim() || $('notes').value.trim())
          ? 'reviewerDiscuss'
          : opt.value + 'Discuss'
        : opt.value,
    )
  drawDesks()
  $('desk').disabled = pending
  const locked = [bound.A, bound.B].find((s) => s?.engine === 'agy' && s.agyAuth === false)
  const trouble = [bound.A, bound.B].find(
    (s) =>
      s?.engine === 'agy' &&
      s.host &&
      (s.agyAuth === null ||
        ['authNetwork', 'listNetwork', 'agyDelivery', 'proxyOffline', 'tunnelFailed'].includes(
          state.reason,
        )),
  )
  $('repair').hidden = !trouble || !!state.running
  if (trouble) {
    const data = cache.get(trouble.host)
    const found = data?.routes?.find((x) => x.result === 'ok')
    const current = data?.agyPort || (data?.route?.mode === 'inherit' ? data.envPort : null)
    $('repair').textContent = lines(
      trouble.host,
      found
        ? t(current === found.port ? 'currentProxy' : 'foundNet') + ' · ' + found.port
        : t('repairNet'),
    )
    $('repair').onclick = () => openNetwork(trouble.host)
  }
  $('assist').hidden = !!running
  $('assist').textContent = locked ? loginHint(locked) : t('assist') + ' ' + t('cost')
  if (!locked && [bound.A, bound.B].some((x) => x?.engine === 'codex'))
    $('assist').textContent += ' ' + t('queueNotice')
  if (!locked && pluginA()) $('assist').textContent += ' ' + t('pluginRefresh')
  $('assist').className = locked ? 'alert' : 'guide'
  $('netOption').hidden = ![bound.A, bound.B].some(
    (x) =>
      proxy &&
      x?.host === proxy.host &&
      (x.engine !== 'agy' || (cache.get(x.host)?.route?.mode || 'inherit') === 'inherit'),
  )
  if ($('netOption').hidden) $('proxy').checked = false
  else
    $('netOption').querySelector('span').textContent =
      t('proxy') + ' · ' + proxy.host + ' ' + proxy.remotePort + ' → 127.0.0.1:' + proxy.localPort
  for (const k of ['A', 'B']) {
    const s = bound[k], panel = $(k).querySelector('.session')
    const tools = panel.querySelector('.sessionTools') || el('div','','sessionTools')
    const btn = tools.firstElementChild || el('button','')
    btn.textContent = t(s ? 'change' : 'choose')
    btn.disabled = !!running
    btn.onclick = () => pick(k)
    if (!btn.parentNode) tools.append(btn)
    const chosen = running ? s?.override : selection(k)
    if (s) {
      const model = $('model'+k) || el('button','','mini')
      model.textContent = t('model')
      model.id = 'model'+k
      model.disabled = !!running
      model.onclick = () => chooseModel(k)
      if (!model.parentNode) tools.append(model)
    } else $('model'+k)?.remove()
    const detail = details(chosen ? {...s,model:chosen} : s)
    if (tools.parentNode) panel.firstElementChild.replaceWith(detail)
    else panel.replaceChildren(detail,tools)
    $(k).classList.toggle('on', !state.paused && state.phase === (k === 'A' ? 'planning' : 'working'))
  }
  $('phase').textContent = activityLabel(
    state.stopping
      ? 'stopping'
      : state.paused
        ? 'paused'
        : state.phase === 'finished' && state.reason
          ? state.reason
          : state.phase,
  )
  $('phase').className = state.phase === 'attention' ? 'warn' : running ? 'live' : ''
  $('round').textContent =
    t('round') + '  ' + state.round + ' / ' + (state.running ? state.limit : $('limit').value)
  $('mail').classList.toggle('fly', !!running && !state.paused)
  $('handoff').hidden = !!running
  $('login').hidden = !!running || !locked
  $('fields').disabled = !!running
  $('pause').textContent = t(state.paused ? 'resume' : 'pause')
  $('refresh').disabled = !!running
  $('stats').textContent = lines(
    [...cache.values()].reduce((n, s) => n + s.rows.length, 0) + ' ' + t('count'),
    hosts.length + ' ' + t('hostCount'),
  )
  $('consent').hidden = ![bound.A, bound.B].some((s) => s && ['aborted', 'unknown'].includes(s.status))
  $('templates').hidden = $('mode').value !== 'custom'
}
function guide() {
  const first = $('start').value === 'worker',
    discussion = $('mode').value === 'discuss'
  if (discussion && pluginA() && ($('start').value === 'previous' || ($('start').value === 'auto' && !$('goal').value.trim() && !$('notes').value.trim())))
    return t('fromReply') + ($('start').value === 'auto' ? ' ' + t('fallbackA') : '')
  if (discussion)
    return lang === 'zh'
      ? (first ? '奶盖先发言，橘子回复。' : '橘子先发言，奶盖回复。') + '只转发讨论内容，不自动写计划。'
      : (first ? t('milk') : t('orange')) + ' speaks first. Replies are relayed without writing plans.'
  const steps =
    lang === 'zh'
      ? [
          '等待两端空闲。',
          first ? '奶盖先执行已有 PLAN.md。' : '橘子先读取进度，创建或更新 PLAN.md。',
          '奶盖执行并更新 PROGRESS.md。',
          '橘子复验，决定结束或继续。',
        ]
      : [
          'Wait for idle sessions.',
          first
            ? 'Mochi follows the existing PLAN.md.'
            : 'Marmalade reviews progress and creates or updates PLAN.md.',
          'Mochi executes and updates PROGRESS.md.',
          'Marmalade reviews and decides whether to continue.',
        ]
  if (first) steps.splice(2, 1)
  if ($('start').value === 'previous') steps[1] = t('previous')
  return steps.map((s, i) => i + 1 + '  ' + s).join('\n')
}
function activityLabel(key) {
  if (state.mode === 'discuss' || (!state.mode && $('mode').value === 'discuss')) {
    if (key === 'planning') return t('speakingA')
    if (key === 'working') return t('speakingB')
  }
  return t(key)
}
function feed() {
  const div = $('feed')
  div.replaceChildren()
  if (!state.logs.length) {
    const zh = lang === 'zh',
      e = el('div', '', 'steps')
    e.append(el('b', zh ? '怎样接管？' : 'How does handoff work?'))
    e.append(
      el(
        'p',
        zh
          ? '选好橘子和奶盖的已有对话。「预览」只查看流程，「接管」立即开始。'
          : 'Choose two existing chats. Preview is read-only. Take over starts immediately.',
      ),
    )
    e.append(el('div', guide(), 'guide'))
    e.append(
      el(
        'p',
        zh
          ? '奶盖每回复一次计一轮。任务提前完成时，接力会自动结束。'
          : 'Each reply from Mochi counts as one round. The relay stops early if the task is complete.',
      ),
    )
    div.append(e)
    return
  }
  for (const item of state.logs) {
    const e = el('div', '', 'event')
    e.append(el('time', new Date(item.time).toLocaleTimeString()), el('b', activityLabel(item.key)))
    if (item.duration) e.append(el('span', ' · ' + elapsed(item.duration), 'mono'))
    if (item.detail) {
      const agy =
        [bound.A, bound.B].find((s) => s?.engine === 'agy' && s.agyAuth === false) ||
        [bound.A, bound.B].find((s) => s?.engine === 'agy')
      e.append(
        el(
          'pre',
          item.key === 'attention' && /already has an active writer/i.test(item.detail)
            ? t('writerBusy')
            : item.detail === 'agyLogin' && agy
              ? loginHint(agy)
              : t(item.detail),
        ),
      )
    }
    if (item.key === 'sentA' || item.key === 'sentB') {
      const details = el('details', '')
      details.append(el('summary', t(item.key)), e)
      div.append(details)
    } else div.append(e)
  }
}
async function renderFeed() {
  const n = ++seq
  for (const id of ['events', 'plan', 'progress']) $(id).classList.toggle('sel', tab === id)
  if (tab === 'events') return feed()
  if (!bound.B) {
    $('feed').textContent = t('select')
    return
  }
  $('feed').textContent = t('load')
  try {
    const docs = await api('docs', { b: brief(bound.B) })
    if (n !== seq) return
    const doc = docs[tab.toUpperCase() + '.md']
    $('feed').replaceChildren(
      el(
        'pre',
        doc.exists ? (doc.text.length === 32000 ? t('tail') + '\n' : '') + doc.text : t('noFile'),
      ),
    )
  } catch (e) {
    if (n === seq) $('feed').textContent = t(e.message)
  }
}
function brief(s) {
  return { id: s.id, kind: s.kind, cwd: s.cwd, host: s.host, engine: s.engine }
}
async function scan(h, folder) {
  const data = await api('scan', { host: h, folder })
  cache.set(h, data)
  warmModels(data)
  for (const k of ['A', 'B']) {
    const old = bound[k] || prefs[k.toLowerCase()]
    if (state.running || state.recoverable) continue
    if (old && old.host === h) {
      bound[k] =
        data.rows.find((x) => identity(x) === identity(old)) ||
        (old.engine === 'agy' ? { ...old, status: 'unknown', title: old.id } : null)
    }
  }
  $('confirm').checked = false
  inspectPriorTask()
  suggestPair()
  draw()
}
async function refresh() {
  $('refresh').disabled = true
  const targets = new Set(['', ...cache.keys()])
  await Promise.all(
    [...targets].map(async (h) => {
      try {
        await scan(h, hosts.find((x) => x.name === h)?.folders[0])
      } catch (e) {
        toast(hostName(h) + ' · ' + e.message)
      }
    }),
  )
  draw()
}
function folders() {
  const h = $('host').value,
    dirs = [
      ...new Set([
        ...(hosts.find((x) => x.name === h)?.folders || []),
        ...(cache.get(h)?.rows || []).map((x) => x.cwd).filter(Boolean),
      ]),
    ]
  $('folder').replaceChildren(opt(t('all'), ''), ...dirs.map((d) => opt(d, d)))
  $('folder').hidden = !dirs.length
  $('folder').value = ''
  $('cwd').value = $('folder').value
  list()
}
function list() {
  const h = $('host').value,
    data = cache.get(h),
    folder = $('folder').value,
    s = $('search').value.toLowerCase()
  $('netPicker').hidden = !h
  $('netPicker').textContent = t('netTitle')
  const div = $('list')
  div.replaceChildren()
  $('availability').textContent = ''
  if (!data) {
    div.textContent = t('scan')
    return
  }
  const rows = data.rows
    .filter(
      (x) =>
        (!folder || x.cwd === folder || x.cwd.startsWith(folder + '/')) &&
        [x.title, x.id, x.cwd, x.model, src(x)].join(' ').toLowerCase().includes(s),
    )
    .sort(
      (a, b) =>
        Number(b.engine === (side === 'A' ? 'agy' : 'codex')) -
        Number(a.engine === (side === 'A' ? 'agy' : 'codex')),
    )
  $('availability').textContent = lines(
    rows.length + ' ' + t('count'),
    'Codex ' + (data.codex ? '✓' : t('notInstalled')),
    'agy ' + (data.agy ? '✓' : t('notInstalled')),
    ...data.warnings,
  )
  for (let x of rows) {
    const btn = el('button', '', 'choice')
    btn.append(details(x))
    btn.append(
      el(
        'div',
        lines(x.id.slice(0, 12), x.time ? new Date(x.time * 1000).toLocaleString() : ''),
        'mono',
      ),
    )
    btn.disabled = x.status === 'missing' || !data[x.engine]
    btn.onclick = () => bind(x)
    div.append(btn)
  }
  if (rows.some((x) => x.engine === 'agy' && x.agyAuth === null)) {
    const found = data.routes?.find((x) => x.result === 'ok')
    if (found) $('netPicker').textContent = lines(t('foundNet'), found.port)
    $('availability').append(el('p', t('authNetwork'), 'alert'))
  }
  if (
    rows.some((x) => x.engine === 'agy' && x.agyAuth === false) &&
    !rows.some((x) => x.engine === 'agy' && x.agyAuth === true)
  )
    $('availability').append(el('p', t('agyLogin'), 'alert'))
  if (!rows.length) div.textContent = t('none') + ' · ' + t('manualHint')
}
function pick(k) {
  side = k
  $('pickTitle').textContent = t('choose') + ' · ' + catName(k)
  $('host').replaceChildren(
    opt(t('local'), ''),
    ...hosts.map((h) => opt(hostName(h.name) + (h.active ? '  ● ' + t('active') : ''), h.name)),
  )
  $('host').value =
    bound[k]?.host ??
    hosts.find((x) => x.name === prefs[k.toLowerCase()]?.host)?.name ??
    (bound[k === 'A' ? 'B' : 'A']?.host || null) ??
    (k === 'B' || !cache.get('')?.agy ? hosts.find((x) => x.active)?.name || '' : '')
  $('search').value = ''
  $('uuid').value = ''
  folders()
  $('picker').showModal()
}
function bind(x) {
  bound[side] = x
  $('confirm').checked = false
  $('picker').close()
  inspectPriorTask()
  suggestPair()
  draw()
  renderFeed()
}
$('host').onchange = () => {
  folders()
  $('search').value = ''
  list()
}
$('search').oninput = list
$('folder').onchange = () => {
  $('cwd').value = $('folder').value
  list()
}
$('close').onclick = () => $('picker').close()
$('scan').onclick = async () => {
  $('scan').disabled = true
  $('list').textContent = t('load')
  try {
    const h = $('host').value,
      f = $('folder').value
    await scan(h, f)
    if (h === $('host').value) {
      folders()
      $('folder').value = f
      $('cwd').value = f
      list()
    }
  } catch (e) {
    $('list').textContent = t(e.message)
  } finally {
    $('scan').disabled = false
  }
}
$('bind').onclick = () => {
  const id = $('uuid').value.trim(),
    cwd = $('cwd').value.trim(),
    host = $('host').value
  if (!cache.get(host)?.agy) {
    $('availability').textContent = t('unavailable')
    return
  }
  if (!/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id) || !cwd) {
    $('availability').textContent = t('badId')
    return
  }
  bind({ id, engine: 'agy', host, cwd, kind: $('source').value, status: 'unknown', title: id })
}
$('tryDiscussion').onclick = () => {
  if ($('goal').value.trim()) {
    $('goal').focus()
    return
  }
  $('mode').value = 'discuss'
  $('start').value = 'reviewer'
  $('goal').value = t('exampleDiscussion')
  draw()
  $('goal').focus()
}
$('preview').onclick = showHandoff
$('go').onclick = () => {
  if (state.running || pending) return
  const { A: a, B: b } = bound
  if (!a || !b || identity(a) === identity(b)) return toast('select')
  if (!$('consent').hidden && !$('confirm').checked) return toast('unverified')
  if ($('start').value === 'wait' && !['idle', 'busy'].includes(b.status)) return toast('confirmWait')
  if (!['minutes', 'stall'].every((k) => $(k).checkValidity() && $(k).value)) return toast('invalid')
  if (!$('limit').checkValidity() || !$('limit').value) return toast('invalid')
  if ($('mode').value === 'custom' && (!$('customA').value.trim() || !$('customB').value.trim()))
    return toast('noNotes')
  if (!$('goalHint').hidden && (priorEnded || $('mode').value === 'discuss')) {
    $('goal').focus()
    return toast('needGoal')
  }
  return takeOver()
}
function showHandoff() {
  const { A: a, B: b } = bound
  $('summary').textContent =
    !a || !b
      ? t('select')
      : [a, b]
          .map(
            (s, i) =>
              (i ? t('milk') : t('orange')) +
              '  ' +
              lines(src(s),selection(i ? 'B':'A') || s.model) +
              ' / ' +
              hostName(s.host) +
              '\n' +
              s.title +
              '\n' +
              s.id +
              '\n' +
              s.cwd,
          )
          .join('\n\n') +
        '\n\n' +
        t($('mode').value === 'discuss' ? 'dialogue' : 'transfer')
  $('route').textContent =
    guide() +
    '\n' +
    lines(
      t('limitInput') + ' ' + $('limit').value,
      t('minutes') + ' ' + $('minutes').value,
      $('goal').value,
    ) +
    '\n' +
    ($('proxy').checked ? '\n' + $('netOption').querySelector('span').textContent : '') +
    '\n' +
    $('assist').textContent
  $('review').showModal()
}
$('back').onclick = () => $('review').close()
async function takeOver() {
  pending = true
  draw()
  let q = {
    lang,
    proxy: $('proxy').checked,
    modelA: selection('A'), modelB: selection('B'),
    a: brief(bound.A),
    b: brief(bound.B),
    limit: Number($('limit').value),
    minutes: Number($('minutes').value),
    stall: Number($('stall').value),
    goal: $('goal').value.trim(),
    confirm: $('confirm').checked,
  }
  for (const id of ['start', 'mode', 'communication', 'documents', 'customA', 'customB', 'notes'])
    q[id] = $(id).value
  try {
    state = await api('start', q)
    tab = 'events'
    renderFeed()
  } catch (e) {
    toast(e.message)
  } finally {
    pending = false
    draw()
  }
}
for (const k of ['pause', 'stop'])
  $(k).onclick = async () => {
    if (pending || state.stopping) return
    pending = true
    try {
      state = await api(k)
    } catch (e) {
      toast(e.message)
    } finally {
      pending = false
      draw()
      renderFeed()
    }
  }
for (const k of ['events', 'plan', 'progress'])
  $(k).onclick = () => {
    tab = k
    renderFeed()
  }
$('mode').onchange =
  $('start').onchange =
  $('limit').onchange =
    () => {
      draw()
      if (tab === 'events') feed()
    }
$('lang').onclick = () => {
  lang = lang === 'zh' ? 'en' : 'zh'
  localStorage.setItem('lang', lang)
  translate()
}
$('refresh').onclick = refresh

$('tour').onclick = () => $('options').click()
$('dismiss').onclick = () => {
  $('welcome').hidden = true
  localStorage.setItem('intro', 'done')
  api('intro').catch(() => {})
}
$('recover').onclick = () => recover('recover')
$('acknowledge').onclick = () => {
  if (confirm(t('ackQuestion'))) recover('acknowledge')
}
async function recover(op) {
  if (pending) return
  pending = true
  draw()
  try {
    state = await api(op, { id: state.runId })
    tab = 'events'
    if (!state.recoverable && !state.running) await refresh()
    renderFeed()
  } catch (e) {
    toast(e.message)
  } finally {
    pending = false
    draw()
  }
}
let loginTarget
$('login').onclick = async () => {
  loginTarget = [bound.A, bound.B].find((s) => s?.engine === 'agy' && s.agyAuth === false)
  if (!loginTarget) return
  $('loginDialog').showModal()
  $('loginStatus').textContent = t('load')
  $('authorize').hidden = $('pasteUrl').hidden = $('finishLogin').hidden = true
  try {
    const { url } = await api('loginBegin', { session: brief(loginTarget) })
    if (!$('loginDialog').open) return
    $('loginStatus').textContent = t('loginPrivacy')
    $('authorize').href = url
    $('authorize').hidden = $('pasteUrl').hidden = $('finishLogin').hidden = false
  } catch (e) {
    $('loginStatus').textContent = t(e.message)
  }
}
$('cancelLogin').onclick = () => $('loginDialog').close()
$('loginDialog').onclose = () => {
  $('callback').value = ''
  $('authorize').removeAttribute('href')
  api('loginCancel').catch(() => {})
}
$('finishLogin').onclick = async () => {
  $('finishLogin').disabled = true
  try {
    const finish = api('loginFinish', { callback: $('callback').value.trim() })
    $('callback').value = ''
    await finish
    catalogs.clear()
    $('loginDialog').close()
    await refresh()
  } catch (e) {
    $('loginStatus').textContent = t(e.message)
  } finally {
    $('finishLogin').disabled = false
  }
}
const button = (label, fn) => {
  const e = el('button', label, 'choice')
  e.onclick = async () => {
    e.disabled = true
    try {
      await fn()
    } catch (err) {
      toast(err.message)
      $('entries').prepend(el('p', t(err.message), 'alert'))
    } finally {
      e.disabled = false
    }
  }
  return e
}
const elapsed = (ms) => Math.round(ms / 1000) + 's'
let revision = 0
async function records(backups) {
  const n = ++revision,
    div = $('entries')
  div.textContent = t('load')
  try {
    if (backups && !bound.B) throw Error('select')
    const b = backups ? brief(bound.B) : null
    const list = await api(backups ? 'backups' : 'history', { b })
    if (n !== revision) return
    div.textContent = list.length ? '' : t('noRecords')
    if (b) div.prepend(el('p', hostName(b.host) + ' · ' + b.cwd, 'mono'))
    for (const r of list) {
      const time = new Date(backups ? r.time * 1000 : r.started).toLocaleString()
      const label = backups
        ? lines(time, r.size + (lang === 'zh' ? ' 字节' : ' bytes'), r.id.slice(0, 10))
        : lines(
            time,
            t(r.reason || r.phase),
            t('round') + ' ' + r.round,
            elapsed((r.ended || Date.now()) - r.started),
          ) +
          '\n' +
          r.a +
          ' → ' +
          r.b
      div.append(
        button(label, async () => {
          const id = r.id
          const data = await api(backups ? 'backup' : 'events', { id, b })
          if (n !== revision) return
          div.replaceChildren(el('strong', label))
          if (backups) {
            div.append(el('pre', data.text))
            if (!state.running && !state.recoverable)
              div.append(
                button(t('restore'), async () => {
                  if (!confirm(t('restoreCheck'))) return
                  await api('restore', { id, b, before: data.before })
                  $('records').close()
                  toast('restored')
                  tab = 'plan'
                  renderFeed()
                }),
              )
          } else {
            for (const item of data) {
              const row = el('details', '')
              row.append(
                el(
                  'summary',
                  lines(
                    new Date(item.time).toLocaleTimeString(),
                    t(item.key),
                    item.duration ? elapsed(item.duration) : '',
                  ),
                ),
              )
              row.append(el('pre', item.detail ? t(item.detail) : ''))
              div.append(row)
            }
            if (state.runId !== id || (!state.running && !state.recoverable))
              div.append(
                button(t('forget'), async () => {
                  if (!confirm(t('confirmForget'))) return
                  await api('forget', { id })
                  await records(false)
                }),
              )
          }
        }),
      )
    }
  } catch (e) {
    div.textContent = t(e.message)
  }
}
$('history').onclick = () => {
  $('records').showModal()
  records(false)
}
$('runs').onclick = () => records(false)
$('backups').onclick = () => records(true)
$('closeRecords').onclick = () => $('records').close()

async function checkUpdate(save) {
  const repo = $('repo').value.trim()
  const info = $('releaseInfo')
  info.textContent = t('load')
  try {
    const release = await api('updates', { repo, auto: $('autoUpdate').checked, save })
    if (!release) {
      info.textContent = t(repo ? 'upToDate' : 'updatesOff')
      return
    }
    const link = el('a', release.tag + ' ↗')
    link.href = release.url
    link.target = '_blank'
    link.rel = 'noopener noreferrer'
    info.replaceChildren(link)
    if (!save) toast('availableUpdate')
  } catch (e) {
    info.textContent = t(e.message)
  }
}
$('checkUpdate').onclick = () => checkUpdate(true)
async function boot() {
  const init = await api('init')
  prefs = init.prefs
  $('repo').value = init.updates?.repo || ''
  $('autoUpdate').checked = !!init.updates?.auto
  if (init.updates?.auto && init.updates.repo) checkUpdate(false)
  $('welcome').hidden = !!prefs.a || init.intro || !!localStorage.getItem('intro')
  hosts = init.hosts
  appVersion = init.version
  $('netSettings').hidden = !hosts.length
  proxy = init.proxy
  lang = localStorage.getItem('lang') || prefs.lang || lang
  translate()
  for (const k of ['limit', 'minutes', 'stall', 'mode', 'communication', 'documents'])
    if (prefs[k] != null) $(k).value = prefs[k]
  state = await api('status')
  if (state.attached) {
    bound = { ...state.attached }
  }
  draw()
  renderFeed()
  try {
    await scan('')
  } catch (e) {
    toast(e.message)
  }
  setInterval(async () => {
    try {
      const next = await api('status')
      if (JSON.stringify(state) !== JSON.stringify(next)) {
        if (next.attached && (next.running || next.recoverable)) bound = { ...next.attached }
        state = next
        draw()
        renderFeed()
      }
    } catch {
      toast('offline')
    }
  }, 1800)
}
boot().catch((e) => toast(e.message))
