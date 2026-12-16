"use client";

import { useState } from "react";
import { Bookmark, Search } from "lucide-react";
import Button from "@/components/ui/Button";
import IconButton from "@/components/ui/IconButton";
import { Input, Textarea, Select } from "@/components/ui/Fields";
import { Checkbox, Switch } from "@/components/ui/Toggle";
import { Badge, Tag } from "@/components/ui/Badge";
import Card from "@/components/ui/Card";
import Tabs from "@/components/ui/Tabs";
import Accordion from "@/components/ui/Accordion";
import Modal from "@/components/ui/Modal";
import { Popover, PopoverItem } from "@/components/ui/Popover";
import Tooltip from "@/components/ui/Tooltip";
import { useToast } from "@/components/ui/Toast";
import { Skeleton, Spinner, ProgressRing, ProgressBar } from "@/components/ui/Feedback";
import { EmptyState, Kbd, Avatar, Divider } from "@/components/ui/Supporting";
import ThemeSwitcher from "@/components/layout/ThemeSwitcher";

export default function Gallery() {
  const [modalOpen, setModalOpen] = useState(false);
  const [checked, setChecked] = useState(false);
  const [switched, setSwitched] = useState(true);
  const { toast } = useToast();

  return (
    <main className="mx-auto flex w-full max-w-[1200px] flex-col gap-12 px-4 py-10 sm:px-6 lg:px-8">
      <header className="border-border flex flex-col gap-5 border-b pb-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-muted font-mono text-xs tracking-[0.18em] uppercase">Component gallery</p>
          <h1 className="font-heading text-text mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">Design system</h1>
        </div>
        <ThemeSwitcher />
      </header>

      <section className="grid gap-8 lg:grid-cols-2">
        <div>
          <h2 className="font-heading text-text mb-5 text-2xl font-semibold">Typography</h2>
          <div className="space-y-3">
            <p className="font-heading text-5xl font-semibold">Display</p>
            <p className="font-heading text-4xl font-semibold">Heading 1</p>
            <p className="font-heading text-3xl font-semibold">Heading 2</p>
            <p className="font-heading text-2xl font-semibold">Heading 3</p>
            <p className="font-heading text-xl font-semibold">Heading 4</p>
            <p className="text-text">Body text for comfortable reading.</p>
            <p className="text-muted text-sm">Small supporting text.</p>
            <p className="text-muted font-mono text-xs tracking-widest uppercase">Caption</p>
            <code className="text-code-text bg-code-bg rounded-sm px-2 py-1 font-mono text-sm">const answer = true</code>
          </div>
        </div>
        <Card hover={false}>
          <h2 className="font-heading text-text mb-5 text-2xl font-semibold">Prose sample</h2>
          <article className="prose-guide">
            <h2>How the event loop works</h2>
            <p>JavaScript executes synchronous work before draining queued microtasks.</p>
            <blockquote>Keep the call stack focused and the queues predictable.</blockquote>
            <ul>
              <li>Call stack</li>
              <li>Microtask queue</li>
              <li>Macrotask queue</li>
            </ul>
            <pre><code>{`Promise.resolve().then(() => {\n  console.log("microtask");\n});`}</code></pre>
            <table>
              <thead><tr><th>Queue</th><th>Examples</th></tr></thead>
              <tbody><tr><td>Microtask</td><td>Promises, queueMicrotask</td></tr></tbody>
            </table>
          </article>
        </Card>
      </section>

      <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <Card><p className="text-muted mb-4 text-sm">Buttons</p><div className="flex flex-wrap gap-2"><Button size="sm">Solid</Button><Button size="sm" variant="outline">Outline</Button><Button size="sm" variant="ghost">Ghost</Button><Button size="sm" variant="danger">Danger</Button></div></Card>
        <Card><p className="text-muted mb-4 text-sm">Icon buttons</p><div className="flex gap-2"><IconButton label="Bookmark"><Bookmark size={18} /></IconButton><IconButton label="Search" variant="outline"><Search size={18} /></IconButton></div></Card>
        <Card><p className="text-muted mb-4 text-sm">Badges and tags</p><div className="flex flex-wrap gap-2"><Badge>Neutral</Badge><Badge tone="accent">Accent</Badge><Badge tone="success">Success</Badge><Tag>JavaScript</Tag></div></Card>
        <Card className="sm:col-span-2"><p className="text-muted mb-4 text-sm">Fields</p><div className="grid gap-3 sm:grid-cols-2"><Input placeholder="Name" /><Select defaultValue="easy"><option value="easy">Easy</option><option value="medium">Medium</option></Select><Textarea placeholder="Notes" className="sm:col-span-2" /></div></Card>
        <Card><p className="text-muted mb-4 text-sm">Switches</p><Checkbox label="Remember" checked={checked} onChange={(event) => setChecked(event.target.checked)} /><Switch label="Notifications" checked={switched} onClick={() => setSwitched((value) => !value)} /></Card>
        <Card className="sm:col-span-2"><p className="text-muted mb-4 text-sm">Tabs</p><Tabs items={[{ value: "core", label: "Core" }, { value: "practice", label: "Practice" }, { value: "advanced", label: "Advanced" }]} /></Card>
        <Card><p className="text-muted mb-4 text-sm">Accordion</p><Accordion title="Show explanation" defaultOpen>Expanded content with a smooth height transition.</Accordion></Card>
      </section>

      <section className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
        <Card><p className="text-muted mb-4 text-sm">Modal</p><Button variant="outline" onClick={() => setModalOpen(true)}>Open dialog</Button></Card>
        <Card><p className="text-muted mb-4 text-sm">Popover</p><Popover label="Options"><PopoverItem onClick={() => toast("Example action complete", "success")}>Run action</PopoverItem></Popover></Card>
        <Card><p className="text-muted mb-4 text-sm">Tooltip</p><Tooltip content="Useful hint"><IconButton label="Information">i</IconButton></Tooltip></Card>
        <Card><p className="text-muted mb-4 text-sm">Toast</p><Button variant="outline" onClick={() => toast("Saved successfully", "success")}>Show toast</Button></Card>
        <Card><p className="text-muted mb-4 text-sm">Skeleton</p><Skeleton className="h-20 w-full" /></Card>
        <Card><p className="text-muted mb-4 text-sm">Spinner</p><Spinner /></Card>
        <Card><p className="text-muted mb-4 text-sm">Progress ring</p><ProgressRing value={68} /></Card>
        <Card><p className="text-muted mb-4 text-sm">Progress bar</p><ProgressBar value={68} /></Card>
        <Card><p className="text-muted mb-4 text-sm">Kbd and avatar</p><div className="flex items-center gap-3"><Kbd>Ctrl K</Kbd><Avatar name="I Shivam" /></div></Card>
        <Card><p className="text-muted mb-4 text-sm">Divider</p><Divider /></Card>
        <Card className="md:col-span-2"><EmptyState title="Nothing here yet" description="Empty states keep future screens clear and calm." /></Card>
      </section>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Example dialog" description="A keyboard-friendly modal with focus management.">
        <p className="text-muted text-sm leading-6">Dialog content remains inside the themed surface.</p>
        <div className="mt-5 flex justify-end"><Button onClick={() => setModalOpen(false)}>Done</Button></div>
      </Modal>
    </main>
  );
}
