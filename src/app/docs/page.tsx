import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHero } from '@/components/PageHero';

export const metadata: Metadata = { title: 'Docs' };

const toc = [
  ['getting-started', 'Getting started'],
  ['projects', 'Projects'],
  ['preview', 'Preview'],
  ['websites', 'Websites'],
  ['ai', 'AI agent and chat'],
  ['tab', 'Tab and Ctrl+K'],
  ['rules', 'Project rules'],
  ['terminal', 'Terminal and Git'],
  ['shortcuts', 'Keyboard shortcuts'],
  ['plans', 'Plans and usage'],
] as const;

const shortcuts = [
  ['Command Palette', 'Ctrl+Shift+P'],
  ['Go to File', 'Ctrl+P'],
  ['Settings', 'Ctrl+,'],
  ['Toggle side bar', 'Ctrl+B'],
  ['Toggle panel', 'Ctrl+J'],
  ['Toggle terminal', 'Ctrl+`'],
  ['New terminal', 'Ctrl+Shift+`'],
  ['Toggle chat', 'Ctrl+Alt+B'],
  ['Edit with AI (inline)', 'Ctrl+K'],
  ['Trigger a suggestion', 'Alt+\\'],
  ['Start preview', 'F5'],
  ['Build Android APK', 'Ctrl+Shift+B'],
  ['Find in files', 'Ctrl+Shift+F'],
  ['Save / Save all', 'Ctrl+S / Ctrl+K S'],
];

export default function DocsPage() {
  return (
    <div className="wrap pb-24">
      <PageHero kicker="Docs" title={<>Atomvs <em>docs.</em></>} lead="How to make apps, websites and programs with Atomvs." />
      <div className="grid gap-12 lg:grid-cols-[220px_1fr]">
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <nav aria-label="On this page" className="flex flex-col gap-1.5 text-sm">
          <span className="mb-1 text-xs font-medium uppercase tracking-wider text-faint">On this page</span>
          {toc.map(([id, label]) => (
            <a key={id} href={`#${id}`} className="text-muted transition-colors hover:text-ink">
              {label}
            </a>
          ))}
        </nav>
      </aside>

      <article className="prose-synkro min-w-0">
        <h2 id="getting-started">Getting started</h2>
        <ol>
          <li><Link href="/download">Download</Link> and install Atomvs.</li>
          <li>Press <strong>Sign in</strong>. Your browser opens this website; after signing in you are back in the app.</li>
          <li>Write what you want in the box and press Enter. Or open a project you already have, clone a repository, or connect over SSH.</li>
        </ol>
        <p>Atomvs looks and works like VS Code: the same menus, command palette (<kbd>Ctrl+Shift+P</kbd>) and shortcuts. To bring over your editor settings, open <strong>Settings › General › Import Settings from VS Code</strong>.</p>

        <h2 id="projects">Projects</h2>
        <p>There is no framework to choose. Your first message decides what is made, and the project gets its own folder in <code>Atomvs</code> in your home folder:</p>
        <ul>
          <li><strong>Phone app</strong> — with Flutter, or React Native and Expo when you ask for it.</li>
          <li><strong>Website</strong> — pages, pictures, a shop or bookings, ready for computer and phone.</li>
          <li><strong>Program</strong> — in the language that suits the task, or the one you name. When that language is not on your computer, Atomvs offers to install it.</li>
        </ul>
        <p>The projects on the left keep their own chats. Write in the language you like; Atomvs answers in the same one.</p>
        <p><strong>Clone repo</strong> clones a Git repository (https or SSH) into a folder you choose and opens it. Private repositories use your usual Git credentials.</p>

        <h2 id="preview">Preview</h2>
        <p>The result runs beside the chat. Apps are shown in a device frame: pick the device from the phone icon, press <kbd>F5</kbd> to start. Websites are shown on a computer, a tablet or a phone; click <code>localhost</code> above them to open the site in your browser. <strong>Detach</strong> moves the preview into its own window.</p>

        <h2 id="websites">Websites: bookings, messages, publishing</h2>
        <p>A site for a business one visits by appointment gets a booking page. Visitors choose a service, a day and a time that is still free. You see bookings, messages and orders at <code>/owner</code> on your site.</p>
        <ol>
          <li>Try it in the preview first: until a database is connected, everything stays in your browser.</li>
          <li>Open <strong>Database</strong>, connect Supabase and create the database for this project. It belongs to your Supabase account.</li>
          <li>Under <strong>Website bookings and messages</strong>, press <strong>Turn on</strong> and approve the change.</li>
          <li>Copy the owner&apos;s private link and keep it to yourself: whoever has it sees the bookings. <strong>New link</strong> makes the old one worthless.</li>
        </ol>
        <p><strong>Publish</strong> builds the finished site and opens its folder. Upload that folder to any web host. Atomvs does not upload it for you.</p>

        <h2 id="ai">AI agent and chat</h2>
        <p>The chat on the right is an agent: it reads files, searches your project, runs commands and edits code. Each step appears inside its reply (Read, Searched, Edited), and every changed file gets a card with its diff.</p>
        <ul>
          <li><strong>Keep / Undo</strong> — apply or discard each change, or all of them, from the bar above the input. <strong>Review</strong> opens a full diff.</li>
          <li><strong>Restore checkpoint</strong> — under any message, undo every file change the agent made from that point on.</li>
          <li><strong>@</strong> — attach files, folders, the current selection, <em>Problems</em>, <em>Terminal</em> output or the <em>Git Diff</em>.</li>
          <li><strong>/</strong> — quick commands: <code>/fix</code>, <code>/explain</code>, <code>/review</code>, <code>/tests</code>, <code>/doc</code>, <code>/refactor</code>, <code>/terminal</code>, <code>/new</code>.</li>
          <li><strong>Images</strong> — paste or drop screenshots into the input to show the agent what you see.</li>
          <li><strong>Chats</strong> — each conversation has a tab; the clock icon lists your history.</li>
        </ul>

        <h2 id="tab">Tab and Ctrl+K</h2>
        <p><strong>Tab</strong> suggests code as you type: <kbd>Tab</kbd> accepts, <kbd>Esc</kbd> dismisses, <kbd>Ctrl+→</kbd> accepts word by word. Turn it on or off from <strong>✦ Tab</strong> in the status bar.</p>
        <p><strong>Ctrl+K</strong> edits the selected code (or the current line) from a short instruction, and shows the result inline to accept or reject.</p>

        <h2 id="rules">Project rules</h2>
        <p>Rules are instructions the AI follows in one project, such as your naming style or the state-management library to use. Open them with <strong>Settings › Rules › Open</strong>; they live in <code>.synkro/rules.md</code>. Atomvs also reads <code>.cursorrules</code>, <code>.cursor/rules/*.mdc</code> and <code>AGENTS.md</code>.</p>

        <h2 id="terminal">Terminal and Git</h2>
        <p>Open a terminal with <kbd>Ctrl+`</kbd> — on the start page too, where it opens in your home folder. <strong>Terminal › Run Active File</strong> saves and runs the current file (Node, TypeScript, Python, Dart, shell, PowerShell, Ruby, Go). Source control lives in the side bar: stage, commit, pull, push and switch branches.</p>

        <h2 id="shortcuts">Keyboard shortcuts</h2>
        <div className="overflow-x-auto">
          <table>
            <thead>
              <tr><th>Action</th><th>Shortcut</th></tr>
            </thead>
            <tbody>
              {shortcuts.map(([action, keys]) => (
                <tr key={action}><td>{action}</td><td><kbd>{keys}</kbd></td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>The full list is in <strong>Help › Keyboard Shortcuts</strong>.</p>

        <h2 id="plans">Plans and usage</h2>
        <p>Every plan includes monthly credits for the agent and chat; see what is left in <strong>Settings › Plan & Usage</strong>. Free includes 150 credits a month on the fast model. Pro (5,000 credits) and Pro+ (12,000 credits) unlock every model and keep working on the fast model when credits run out. See <Link href="/pricing">pricing</Link>.</p>
      </article>
      </div>
    </div>
  );
}
