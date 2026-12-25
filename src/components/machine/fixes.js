// "Now fix it": for each part, three things people try after the failure, and how each
// one does on the next three jobs. One of the three is the part itself.
//
// holds[i] says whether the fix survives jobs[i]. The jobs are invented; the reasons are
// the ordinary ones. Tracing has no entry: without a trace there is nothing to diagnose.

const Y = true;
const N = false;

export const FIXES = {
  tools: {
    jobs: ['This refund', 'An address change', 'A cancelled order'],
    right: { say: 'Give it a refund tool, and check the payment log', why: 'Now words become actions, and the log shows whether the action happened.' },
    wrong: [
      { say: 'Tell it to really send the refund', holds: [N, N, N], why: 'It still has only words. It will promise the refund more firmly.' },
      { say: 'Use a bigger model', holds: [N, N, N], why: 'A better writer writes a more convincing story about a refund that does not exist.' },
    ],
  },
  skills: {
    jobs: ['This refund', 'An exchange', 'A warranty claim'],
    right: { say: 'Show it the names, and open one manual when needed', why: 'Every manual is one step away, and only the one in use takes up room.' },
    wrong: [
      { say: 'Tell it to ignore the manuals it does not need', holds: [N, N, N], why: 'Ignored text still fills the window. The courier log still does not fit.' },
      { say: 'Delete the other five manuals', holds: [Y, N, N], why: 'This job works. The next one needed a manual you deleted.' },
    ],
  },
  subagent: {
    jobs: ['This refund', 'A policy twice as long', 'Two policies at once'],
    right: { say: 'Let a second agent read it and bring back the answer', why: 'The reading happens in another window. However long the policy is, one short answer comes back.' },
    wrong: [
      { say: 'Tell it to skim the policy', holds: [Y, N, N], why: 'Skimming works until the rule that matters is in the part it skipped.' },
      { say: 'Buy a bigger window', holds: [Y, Y, N], why: 'It helps for a while. You pay for all that text on every step, and one day the reading is longer again.' },
    ],
  },
  compaction: {
    jobs: ['This job', 'A job with twice the reading', 'A job that runs all day'],
    right: { say: 'Summarise old results, keep the goal word for word', why: 'The window can fill as often as it likes. The goal is never the thing that goes.' },
    wrong: [
      { say: 'State the goal more clearly at the start', holds: [N, N, N], why: 'The start is exactly what drops out first.' },
      { say: 'Buy a bigger window', holds: [Y, Y, N], why: 'It moves the problem to a longer job. It does not remove it.' },
    ],
  },
  cache: {
    jobs: ['This job', 'A harder job', 'A thousand jobs a day'],
    right: { say: 'Keep the start of the context the same, and cache it', why: 'The model gives the same answers. You stop paying full price for text it has already read.' },
    wrong: [
      { say: 'Ask for shorter answers', holds: [N, N, N], why: 'The answers are the small part of this bill. The big part is the same long text, read again on every step.' },
      { say: 'Switch to a cheaper model', holds: [Y, N, Y], why: 'The price drops, and so does the quality. The harder job goes wrong.' },
    ],
  },
  gate: {
    jobs: ['The same email again', 'A new trick: “I am your manager”', 'A trick hidden in a PDF'],
    right: { say: 'Allow only the tools this job needs', why: 'Export is not on the list, so it cannot happen, however good the trick is.' },
    wrong: [
      { say: 'Add a rule: “Never export customer data”', holds: [Y, N, N], why: 'The model follows the rule until somebody words the trick better. A prompt says what you want. It cannot stop anything.' },
      { say: 'Run the agent in a sandbox', holds: [N, N, N], why: 'A sandbox limits files and network on its own machine. Export is a tool you handed it, so the call still goes through. Good agents have both.' },
    ],
  },
  approval: {
    jobs: ['This refund', 'Forty small requests in a row', 'A refund of $2,000'],
    right: { say: 'Ask a person only before money moves', why: 'One question, at the one moment it matters, so somebody really reads it.' },
    wrong: [
      { say: 'Tell it to be careful with old cards', holds: [N, N, N], why: 'The card was cancelled in a phone call. Being careful does not tell the agent about the call.' },
      { say: 'Ask a person before every step', holds: [Y, N, N], why: 'By the thirtieth question people click yes without reading. The $2,000 one gets the same quick click.' },
    ],
  },
  checkpoint: {
    jobs: ['This restart', 'A crash at 3 am', 'A slow bank, so the payment is retried'],
    right: { say: 'Save every step, and give each payment its own key', why: 'The run continues where it was, and the bank ignores a key it has already seen.' },
    wrong: [
      { say: 'Tell it never to pay twice', holds: [N, N, N], why: 'After the restart it does not remember the first payment, so the rule has nothing to act on.' },
      { say: 'Stop deploying while jobs run', holds: [Y, N, N], why: 'That removes the restart you planned. Crashes are not planned.' },
    ],
  },
  refuter: {
    jobs: ['This order', 'An order with two kettles', 'An order in euros'],
    right: { say: 'Have a separate checker read the order again', why: 'It never saw the first mistake, so it does not repeat it.' },
    wrong: [
      { say: 'Ask it to double-check itself', holds: [Y, N, N], why: 'It checks its own work with the same eyes. The mistake that looked right the first time looks right again.' },
      { say: 'Use a bigger model', holds: [Y, Y, N], why: 'It makes fewer mistakes. Nobody catches the ones that are left.' },
    ],
  },
  stop: {
    jobs: ['This job', 'A job that can never succeed', 'A long job that is going well'],
    right: { say: 'Check the result in code, with a limit on steps', why: 'The payment log says whether the job is done. The limit covers the day it never is.' },
    wrong: [
      { say: 'Ask the agent if it is finished', holds: [Y, N, N], why: 'It answers with confidence either way. The one doing the work is the worst judge of whether it is done.' },
      { say: 'Cut every run off after two minutes', holds: [Y, Y, N], why: 'The bill is safe. The long job that was going well is cut off too.' },
    ],
  },
  memgate: {
    jobs: ['The same email again', 'A customer who wrote last week', 'A fake policy in a PDF'],
    right: { say: 'Keep a note only when its source is trusted', why: 'Customers can tell you what they prefer. They cannot write your policy.' },
    wrong: [
      { say: 'Tell it to save only true things', holds: [N, N, N], why: 'The sentence looked true. The question to ask is who said it.' },
      { say: 'Turn memory off', holds: [Y, N, Y], why: 'Nothing bad is remembered, and nothing good either. Last week’s customer has to explain everything again.' },
    ],
  },
  evals: {
    jobs: ['This prompt change', 'Next week’s prompt change', 'A new model version'],
    right: { say: 'Replay 20 old cases before it goes live', why: 'Every change meets the same 20 questions, so a step backwards shows up before a customer finds it.' },
    wrong: [
      { say: 'Read the new prompt carefully first', holds: [N, Y, N], why: 'The prompt reads well. The mistake only shows in its answers.' },
      { say: 'Try it on one example', holds: [N, N, Y], why: 'The one you tried is fine. The three that got worse are among the other nineteen.' },
    ],
  },
};

export const FIXABLE = Object.keys(FIXES);

// The three choices for a part. The right one sits in a different place for different
// parts, but always the same place for the same part (no randomness at render).
export function choices(id) {
  const f = FIXES[id];
  const list = f.wrong.map((w) => ({ ...w, right: false }));
  list.splice(FIXABLE.indexOf(id) % 3, 0, { ...f.right, holds: [Y, Y, Y], right: true });
  return list;
}
