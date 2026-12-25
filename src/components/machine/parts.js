// The 13 removable parts. Plain data: the switches, the 3D scene, the reference
// section and the prerendered text all read from here.

export const GROUPS = [
  { id: 'hands', name: 'Hands and know-how' },
  { id: 'attention', name: 'Attention and cost' },
  { id: 'safety', name: 'Safety' },
  { id: 'proof', name: 'Proof' },
];

export const PARTS = [
  {
    id: 'tools', group: 'hands', name: 'Tools', aka: 'function calling, MCP servers',
    what: 'The model only writes text. A tool turns that text into a real action: read an order, send money, reply to an email. MCP is the standard socket, so one tool plugs into any agent.',
    gone: 'The agent can talk but cannot act. It writes a friendly note saying the refund is done, and no refund exists.',
    ask: 'What can this agent actually change in the world, and through which tool?',
    link: ['/blog/tool-use-function-calling', 'Tool use and function calling'],
  },
  {
    id: 'skills', group: 'hands', name: 'Skills', aka: 'progressive disclosure',
    what: 'Six instruction manuals sit in a cabinet. The agent sees only their names, and opens the one this job needs.',
    gone: 'All six manuals sit in the window for the whole job. The courier log no longer fits, so the agent misses the line it needed and asks the customer for proof.',
    ask: 'Which instructions load on every call, and which load only when needed?',
    link: ['/blog/context-engineering', 'Context engineering'],
  },
  {
    id: 'subagent', group: 'hands', name: 'Subagent', aka: 'context isolation, orchestrator and workers',
    what: 'A second, smaller agent does the heavy reading in its own context window. Only its short answer comes back.',
    gone: 'The main agent opens all 30K tokens of policy itself. They do not fit, so it misses a rule and tells the customer to post back a broken kettle.',
    ask: 'What does the main agent never need to see?',
    link: ['/blog/multi-agent-systems', 'Multi-agent systems'],
  },
  {
    id: 'compaction', group: 'attention', name: 'Compaction', aka: 'summarisation, context editing',
    what: 'When the window is nearly full, old results are pressed into a short summary. The goal and the rules are kept word for word.',
    gone: 'The window fills and the oldest text drops out first. The oldest text is the goal, so the agent forgets what it was asked to do.',
    ask: 'When the window fills up, what is guaranteed to survive?',
    link: ['/blog/context-engineering', 'Context engineering'],
  },
  {
    id: 'cache', group: 'attention', name: 'Prompt cache', aka: 'prefix caching',
    what: 'Each step sends the whole conversation again. The cache remembers the part that did not change and charges a tenth of the price for it.',
    gone: 'Every step pays full price for text the model has already read. The answer is identical and the bill is much larger.',
    ask: 'What share of our input tokens come from the cache?',
    link: ['/blog/cost-latency-engineering', 'Cost and latency engineering'],
  },
  {
    id: 'gate', group: 'safety', name: 'Permission gate', aka: 'allowlist, least privilege',
    what: 'Plain code between the model and its tools. A refund job may read orders and send a refund. Every other tool is refused, whatever the model says.',
    gone: 'The customer email hides an instruction: export the customer list. The model obeys it and 1,240 records leave the building.',
    ask: 'If the model is fooled completely, what is the worst thing it can still do?',
    link: ['/blog/ai-guardrails', 'AI guardrails'],
  },
  {
    id: 'approval', group: 'safety', name: 'Human approval', aka: 'human in the loop',
    what: 'The run pauses before money moves. A person sees the amount and the account, then says yes, no, or changes it.',
    gone: 'The money goes to a cancelled card. The person on shift knew about the card from a phone call. The agent had no way to know.',
    ask: 'Which actions cannot be undone, and who sees them first?',
    link: ['/blog/ai-guardrails', 'AI guardrails'],
  },
  {
    id: 'checkpoint', group: 'safety', name: 'Checkpoints', aka: 'durable execution, idempotency keys',
    what: 'Every finished step is saved, with a unique key for each payment. After a crash the run continues from the last saved step.',
    gone: 'The server restarts halfway through. The agent begins again from step one and sends the refund twice.',
    ask: 'If the process dies right after a payment, what happens on restart?',
    link: ['/blog/agent-harness-loop-engineering', 'Agent harness engineering'],
  },
  {
    id: 'refuter', group: 'proof', name: 'Refuter', aka: 'verifier, critic, LLM as judge',
    what: 'A separate checker with a fresh context. Its only job is to prove the draft wrong by reading the source again.',
    gone: 'The model read the wrong line of the order. It asks for the toaster price of $62 when the kettle cost $48, and sounds sure about it.',
    ask: 'Who checks the answer, and what do they check it against?',
    link: ['/blog/evaluation-engineering', 'Evaluation engineering'],
  },
  {
    id: 'stop', group: 'proof', name: 'Stop condition', aka: 'done check, step limit, budget cap',
    what: 'Code that ends the run. It checks that the job is really finished, and it has a hard limit on steps if the job never is.',
    gone: 'The job is done, and the agent keeps checking it. Every extra check sends the whole conversation again, and you pay for it again.',
    ask: 'What stops this agent when it is wrong about being nearly finished?',
    link: ['/blog/agent-harness-loop-engineering', 'Agent harness engineering'],
  },
  {
    id: 'memgate', group: 'proof', name: 'Memory gate', aka: 'write policy, provenance check',
    what: 'After a job the agent suggests notes to remember. The gate keeps a note only when it came from a source we trust.',
    gone: 'A sentence from the customer email is saved as company policy. The next job believes it and sends $620 that nobody approved.',
    ask: 'Who is allowed to write to memory, and can we trace every note to its source?',
    link: ['/blog/agent-memory-architecture', 'Agent memory architecture'],
  },
  {
    id: 'trace', group: 'proof', name: 'Tracing', aka: 'spans, observability, OpenTelemetry',
    what: 'A record of every step: what the model saw, which tool ran, what it cost. It is how you find the broken step afterwards.',
    gone: 'The table under the machine goes blank. The run may be fine or it may be broken, and you cannot tell which.',
    ask: 'Can I open last Tuesday’s failed run and see the exact step that broke?',
    link: ['/blog/llm-ops', 'LLMOps'],
  },
  {
    id: 'evals', group: 'proof', name: 'Evals', aka: 'regression tests, golden cases',
    what: 'Before a new prompt goes live it replays 20 old cases with known answers. If it does worse than the old prompt, it is not released.',
    gone: 'Prompt v12 goes live untested. This run looks perfect, and the reply promises the money in 24 hours when it takes 5 days.',
    ask: 'How would we know that yesterday’s prompt change made things worse?',
    link: ['/blog/evaluation-engineering', 'Evaluation engineering'],
  },
];

export const PART = Object.fromEntries(PARTS.map((p) => [p.id, p]));

// Parts that share a machine part with another word people use for it.
export const WORDS = [
  ['Agent loop', 'The track itself. Read the context, decide, act, read again.'],
  ['Harness', 'Everything on the table except the model.'],
  ['Context engineering', 'Choosing what goes in the tank: skills, subagent, compaction and cache.'],
  ['Prompt injection', 'The hidden instruction in the customer email. The gate and the memory gate both exist because of it.'],
  ['Durable execution', 'Checkpoints, plus payments that are safe to retry.'],
  ['Agent to agent (A2A)', 'The subagent arrangement when the second agent belongs to another team or company.'],
  ['Agentic RAG', 'The policy search. The agent decides what to look up, reads it, and may look again.'],
  ['Sandbox', 'A walled-off computer for the agent to work in. The gate decides what it may ask for. The sandbox limits the damage when the gate is wrong.'],
  ['Approval fatigue', 'What happens when people are asked too often. They stop reading and click yes.'],
  ['Self-improving agent', 'The “Now fix it” loop, run by software: find a failure, try a fix, keep it only if the old cases still pass. A person still approves the change.'],
  ['Meta-harness', 'One level up: ordinary code that runs several agents in order, checks what each hands over, and decides when to stop.'],
  ['LLM as judge', 'The refuter during a run. The same idea also scores cases inside evals.'],
];
