"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, CircleCheck, Plus, Rocket, Trash, X } from "lucide-react";
import { toast } from "sonner";
import { apiPost, ApiClientError } from "@/lib/client-api";
import { suggestSkills, SKILL_CATEGORIES, findTaxonomySkill } from "@/lib/skills-taxonomy";
import { DEGREE_TYPES, EXPERIENCE_LEVELS, JOB_CATEGORIES, PAKISTAN_CITIES, PROVINCES, YEARS, workplaceLabel } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectOption } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

type Bundle = {
  user: { name: string };
  profile: {
    headline: string | null; phone: string | null; city: string | null; province: string | null; bio: string | null;
    githubUrl: string | null; linkedinUrl: string | null; portfolioUrl: string | null;
    preferredJobTitle: string | null; preferredSalaryMin: number | null; preferredSalaryMax: number | null;
    preferredWorkplace: string; preferredLocations: string[]; preferredCategories: string[];
    experienceLevel: string; willingToRelocate: boolean;
  } | null;
  education: Array<{ id: string; degree: string; fieldOfStudy: string | null; institution: string; startYear: number | null; endYear: number | null; grade: string | null; isCurrent: boolean }>;
  experience: Array<{ id: string; title: string; company: string; employmentType: string | null; location: string | null; startDate: string; endDate: string | null; isCurrent: boolean; description: string | null }>;
  skills: Array<{ name: string; level: string }>;
  projects: Array<{ id: string; title: string; description: string | null; link: string | null; technologies: string[] }>;
};

const STEPS = ["Personal", "Education", "Experience", "Skills", "Projects", "Preferences"];

export function OnboardingWizard({ bundle, startStep = 1 }: { bundle: Bundle; startStep?: number }) {
  const router = useRouter();
  const [step, setStep] = useState(startStep);
  const [busy, setBusy] = useState(false);
  const [doneSteps, setDoneSteps] = useState<number[]>([]);

  // Step 1 — personal
  const [personal, setPersonal] = useState<Record<string, string>>({
    name: bundle.user.name ?? "",
    headline: bundle.profile?.headline ?? "",
    phone: bundle.profile?.phone ?? "",
    city: bundle.profile?.city ?? "",
    province: bundle.profile?.province ?? "",
    bio: bundle.profile?.bio ?? "",
    githubUrl: bundle.profile?.githubUrl ?? "",
    linkedinUrl: bundle.profile?.linkedinUrl ?? "",
    portfolioUrl: bundle.profile?.portfolioUrl ?? "",
  });

  // Step 2 — education
  const [education, setEducation] = useState<EduItem[]>(
    bundle.education.length ? bundle.education.map((entry) => ({
      id: entry.id,
      degree: entry.degree,
      fieldOfStudy: entry.fieldOfStudy ?? "",
      institution: entry.institution,
      startYear: entry.startYear?.toString() ?? "",
      endYear: entry.endYear?.toString() ?? "",
      grade: entry.grade ?? "",
      isCurrent: entry.isCurrent,
    })) : [{ id: crypto.randomUUID(), degree: "BS", fieldOfStudy: "", institution: "", startYear: "", endYear: "", grade: "", isCurrent: false }]
  );

  // Step 3 — experience
  const [experience, setExperience] = useState<Array<{ title: string; company: string; employmentType: string; location: string; startDate: string; endDate: string; isCurrent: boolean; description: string }>>(
    bundle.experience.length
      ? bundle.experience.map((e) => ({ title: e.title, company: e.company, employmentType: e.employmentType ?? "full_time", location: e.location ?? "", startDate: e.startDate, endDate: e.endDate ?? "", isCurrent: e.isCurrent, description: e.description ?? "" }))
      : []
  );

  // Step 4 — skills
  const [skills, setSkills] = useState<Array<{ name: string; level: string }>>(bundle.skills.map((s) => ({ name: s.name, level: s.level })));
  const [skillInput, setSkillInput] = useState("");
  const suggestions = useMemo(() => {
    const q = skillInput.trim();
    if (q.length < 2) return [];
    return suggestSkills(q, 6).filter((s) => !skills.some((k) => k.name.toLowerCase() === s.toLowerCase()));
  }, [skillInput, skills]);

  // Step 5 — projects
  const [projects, setProjects] = useState<Array<{ title: string; description: string; link: string; technologies: string[] }>>(
    bundle.projects.length ? bundle.projects.map((p) => ({ title: p.title, description: p.description ?? "", link: p.link ?? "", technologies: p.technologies ?? [] })) : []
  );

  // Step 6 — preferences
  const [prefs, setPrefs] = useState<Record<string, string | boolean | string[]>>({
    preferredJobTitle: bundle.profile?.preferredJobTitle ?? "",
    preferredSalaryMin: bundle.profile?.preferredSalaryMin?.toString() ?? "",
    preferredSalaryMax: bundle.profile?.preferredSalaryMax?.toString() ?? "",
    preferredWorkplace: bundle.profile?.preferredWorkplace ?? "any",
    preferredLocations: bundle.profile?.preferredLocations ?? [],
    preferredCategories: bundle.profile?.preferredCategories ?? [],
    experienceLevel: bundle.profile?.experienceLevel ?? "fresher",
    willingToRelocate: bundle.profile?.willingToRelocate ?? false,
  });

  const percent = Math.round(((step - 1) / STEPS.length) * 100);

  function addEducation() {
    setEducation((e) => [...e, { id: crypto.randomUUID(), degree: "BS", fieldOfStudy: "", institution: "", startYear: "", endYear: "", grade: "", isCurrent: false }]);
  }
  function addExperience() {
    setExperience((e) => [...e, { title: "", company: "", employmentType: "internship", location: "", startDate: "", endDate: "", isCurrent: false, description: "" }]);
  }
  function addProject() {
    setProjects((p) => [...p, { title: "", description: "", link: "", technologies: [] }]);
  }
  function addSkill(name: string, level = "intermediate") {
    if (!skills.some((s) => s.name.toLowerCase() === name.toLowerCase())) setSkills((s) => [...s, { name, level }]);
    setSkillInput("");
  }

  async function saveStep(current: number): Promise<boolean> {
    setBusy(true);
    try {
      let data: unknown;
      if (current === 1) {
        if (personal.name.trim().length < 2) { toast.error("Please enter your full name."); setBusy(false); return false; }
        data = personal;
      } else if (current === 2) {
        const valid = education.filter((e) => e.institution.trim() !== "" || e.degree.trim() !== "");
        for (const e of valid) {
          if (!e.degree.trim()) { toast.error("Each education entry needs a degree."); setBusy(false); return false; }
          if (!e.institution.trim()) { toast.error("Each education entry needs an institution."); setBusy(false); return false; }
        }
        data = valid.map((e) => ({ ...e, startYear: e.startYear ? Number(e.startYear) : null, endYear: e.endYear ? Number(e.endYear) : null }));
      } else if (current === 3) {
        for (const e of experience) {
          if (!e.title.trim() || !e.company.trim()) { toast.error("Each experience entry needs a title and company."); setBusy(false); return false; }
          if (!/^\d{4}-\d{2}$/.test(e.startDate)) { toast.error("Start dates must be in YYYY-MM format."); setBusy(false); return false; }
        }
        data = experience.map((e) => ({ ...e, endDate: e.endDate || null }));
      } else if (current === 4) {
        if (skills.length === 0) { toast.error("Add at least one skill."); setBusy(false); return false; }
        data = skills;
      } else if (current === 5) {
        const valid = projects.filter((p) => p.title.trim() !== "");
        data = valid.map((p) => ({ ...p, technologies: p.technologies }));
      } else {
        data = {
          ...prefs,
          preferredSalaryMin: prefs.preferredSalaryMin ? Number(prefs.preferredSalaryMin) : null,
          preferredSalaryMax: prefs.preferredSalaryMax ? Number(prefs.preferredSalaryMax) : null,
        };
      }
      await apiPost("/api/profile", { step: current, data });
      setDoneSteps((d) => (d.includes(current) ? d : [...d, current]));
      return true;
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "Could not save this step.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function next() {
    const okDone = await saveStep(step);
    if (!okDone) return;
    if (step < 6) setStep(step + 1);
    else {
      try {
        await apiPut("/api/profile");
        toast.success("Profile complete! Finding your matches…");
        router.push("/dashboard");
        router.refresh();
      } catch {
        toast.error("Could not finish onboarding.");
      }
    }
  }

  async function skip() {
    if (step < 6) setStep(step + 1);
  }

  async function prev() {
    if (step > 1) setStep(step - 1);
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-muted-foreground">Step {step} of 6 · {STEPS[step - 1]}</p>
          <p className="text-sm font-semibold">{percent}%</p>
        </div>
        <Progress value={percent} className="mt-2" />
        <div className="mt-3 flex gap-1.5">
          {STEPS.map((label, i) => (
            <button
              key={label}
              onClick={() => i + 1 < step && setStep(i + 1)}
              disabled={i + 1 > step}
              className={cn(
                "flex flex-1 items-center justify-center gap-1 rounded-md border px-2 py-1.5 text-[11px] font-medium transition-colors",
                i + 1 === step ? "border-primary bg-accent text-accent-foreground" : i + 1 < step ? "cursor-pointer border-border text-muted-foreground hover:bg-accent/60" : "border-border text-muted-foreground/50"
              )}
              title={label}
            >
              {doneSteps.includes(i + 1) && <CircleCheck className="size-3 text-success" />}
              <span className="hidden sm:inline">{label}</span>
              <span className="sm:hidden">{i + 1}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Step content */}
      <div className="rounded-xl border bg-card p-6">
        {step === 1 && <StepPersonal personal={personal} setPersonal={setPersonal} />}
        {step === 2 && <StepEducation education={education} setEducation={setEducation} add={addEducation} />}
        {step === 3 && <StepExperience experience={experience} setExperience={setExperience} add={addExperience} />}
        {step === 4 && <StepSkills skills={skills} setSkills={setSkills} input={skillInput} setInput={setSkillInput} suggestions={suggestions} addSkill={addSkill} />}
        {step === 5 && <StepProjects projects={projects} setProjects={setProjects} add={addProject} />}
        {step === 6 && <StepPreferences prefs={prefs} setPrefs={setPrefs} />}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between">
        <Button variant="ghost" onClick={prev} disabled={step === 1 || busy}>
          <ArrowLeft className="size-4" /> Back
        </Button>
        <div className="flex gap-2">
          {(step === 3 || step === 5) && !busy && (
            <Button variant="ghost" onClick={skip} className="text-muted-foreground">
              {step === 3 ? "I'm a fresher — skip" : "Skip projects"}
            </Button>
          )}
          <Button onClick={next} disabled={busy} size="lg">
            {busy && <Spinner className="size-4" />}
            {step === 6 ? <><Rocket className="size-4" /> Finish & see matches</> : <>Save & continue <ArrowRight className="size-4" /></>}
          </Button>
        </div>
      </div>
    </div>
  );
}

/* ─────────────── Steps ─────────────── */

function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <div>
      <Label>{label}</Label>
      <div className="mt-1.5">{children}</div>
      {hint && <p className="text-muted-foreground mt-1 text-xs">{hint}</p>}
    </div>
  );
}

function StepPersonal({ personal, setPersonal }: { personal: Record<string, string>; setPersonal: React.Dispatch<React.SetStateAction<Record<string, string>>> }) {
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setPersonal((p) => ({ ...p, [k]: e.target.value }));
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold">Tell us about yourself</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name *"><Input value={personal.name} onChange={set("name")} placeholder="e.g. Muhammad Bilal" /></Field>
        <Field label="Headline" hint="Shown next to your name"><Input value={personal.headline} onChange={set("headline")} placeholder="e.g. Frontend Developer (React)" /></Field>
        <Field label="Phone"><Input value={personal.phone} onChange={set("phone")} placeholder="+92 3XX XXXXXXX" /></Field>
        <Field label="City">
          <Select value={personal.city} onChange={set("city")}>
            <SelectOption value="">Select city…</SelectOption>
            {PAKISTAN_CITIES.map((c) => <SelectOption key={c} value={c}>{c}</SelectOption>)}
          </Select>
        </Field>
        <Field label="Province">
          <Select value={personal.province} onChange={set("province")}>
            <SelectOption value="">Select…</SelectOption>
            {PROVINCES.map((p) => <SelectOption key={p} value={p}>{p}</SelectOption>)}
          </Select>
        </Field>
        <Field label="Portfolio URL"><Input value={personal.portfolioUrl} onChange={set("portfolioUrl")} placeholder="https://…" /></Field>
        <Field label="GitHub URL"><Input value={personal.githubUrl} onChange={set("githubUrl")} placeholder="https://github.com/…" /></Field>
        <Field label="LinkedIn URL"><Input value={personal.linkedinUrl} onChange={set("linkedinUrl")} placeholder="https://linkedin.com/in/…" /></Field>
      </div>
      <Field label="Bio" hint={`${personal.bio.length}/1200 — what should recruiters know about you?`}>
        <Textarea value={personal.bio} onChange={set("bio")} rows={4} maxLength={1200} placeholder="I'm a CS graduate who enjoys…" />
      </Field>
    </div>
  );
}

type EduItem = { id: string; degree: string; fieldOfStudy: string; institution: string; startYear: string; endYear: string; grade: string; isCurrent: boolean };

function StepEducation({ education, setEducation, add }: { education: EduItem[]; setEducation: React.Dispatch<React.SetStateAction<EduItem[]>>; add: () => void }) {
  const update = (id: string, k: keyof EduItem, value: string | boolean) =>
    setEducation((list) => list.map((e) => (e.id === id ? { ...e, [k]: value } : e)));
  const remove = (id: string) => setEducation((list) => list.filter((e) => e.id !== id));
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Education</h2>
        <Button variant="outline" size="sm" onClick={add}><Plus className="size-4" /> Add</Button>
      </div>
      {education.map((e, i) => (
        <div key={e.id} className="rounded-lg border p-4">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-sm font-medium">Education {i + 1}</p>
            {education.length > 1 && (
              <button onClick={() => remove(e.id)} className="text-muted-foreground hover:text-destructive cursor-pointer" aria-label="Remove"><Trash className="size-4" /></button>
            )}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Degree *">
              <Select value={e.degree} onChange={(ev) => update(e.id, "degree", ev.target.value)}>
                {DEGREE_TYPES.map((d) => <SelectOption key={d} value={d}>{d}</SelectOption>)}
              </Select>
            </Field>
            <Field label="Field of study"><Input value={e.fieldOfStudy} onChange={(ev) => update(e.id, "fieldOfStudy", ev.target.value)} placeholder="Computer Science" /></Field>
            <Field label="Institution *"><Input value={e.institution} onChange={(ev) => update(e.id, "institution", ev.target.value)} placeholder="University name" /></Field>
            <Field label="Grade / CGPA"><Input value={e.grade} onChange={(ev) => update(e.id, "grade", ev.target.value)} placeholder="3.5 CGPA / 82%" /></Field>
            <Field label="Start year">
              <Select value={e.startYear} onChange={(ev) => update(e.id, "startYear", ev.target.value)}>
                <SelectOption value="">Select…</SelectOption>
                {YEARS.map((y) => <SelectOption key={y} value={String(y)}>{y}</SelectOption>)}
              </Select>
            </Field>
            <Field label="End year">
              <Select value={e.endYear} onChange={(ev) => update(e.id, "endYear", ev.target.value)}>
                <SelectOption value="">Select…</SelectOption>
                {YEARS.map((y) => <SelectOption key={y} value={String(y)}>{y}</SelectOption>)}
              </Select>
            </Field>
          </div>
          <label className="mt-3 flex cursor-pointer items-center gap-2 text-sm">
            <Checkbox checked={e.isCurrent} onCheckedChange={(v) => update(e.id, "isCurrent", v === true)} />
            Currently studying here
          </label>
        </div>
      ))}
    </div>
  );
}

type ExpItem = { title: string; company: string; employmentType: string; location: string; startDate: string; endDate: string; isCurrent: boolean; description: string };

function StepExperience({ experience, setExperience, add }: { experience: ExpItem[]; setExperience: React.Dispatch<React.SetStateAction<ExpItem[]>>; add: () => void }) {
  const update = (i: number, k: keyof ExpItem, value: string | boolean) =>
    setExperience((list) => list.map((e, idx) => (idx === i ? { ...e, [k]: value } : e)));
  const remove = (i: number) => setExperience((list) => list.filter((_, idx) => idx !== i));
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Experience</h2>
          <p className="text-muted-foreground text-sm">Internships, jobs, freelance — fresher? Skip this step.</p>
        </div>
        <Button variant="outline" size="sm" onClick={add}><Plus className="size-4" /> Add</Button>
      </div>
      {experience.length === 0 && (
        <div className="rounded-lg border border-dashed p-6 text-center">
          <p className="text-muted-foreground text-sm">No experience added yet. Internships and freelance work count!</p>
          <Button variant="outline" size="sm" className="mt-3" onClick={add}><Plus className="size-4" /> Add experience</Button>
        </div>
      )}
      {experience.map((e, i) => (
        <div key={i} className="rounded-lg border p-4">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-sm font-medium">Experience {i + 1}</p>
            <button onClick={() => remove(i)} className="text-muted-foreground hover:text-destructive cursor-pointer" aria-label="Remove"><Trash className="size-4" /></button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Job title *"><Input value={e.title} onChange={(ev) => update(i, "title", ev.target.value)} placeholder="Frontend Developer Intern" /></Field>
            <Field label="Company *"><Input value={e.company} onChange={(ev) => update(i, "company", ev.target.value)} placeholder="Company name" /></Field>
            <Field label="Type">
              <Select value={e.employmentType} onChange={(ev) => update(i, "employmentType", ev.target.value)}>
                <SelectOption value="internship">Internship</SelectOption>
                <SelectOption value="full_time">Full-time</SelectOption>
                <SelectOption value="part_time">Part-time</SelectOption>
                <SelectOption value="contract">Contract</SelectOption>
                <SelectOption value="freelance">Freelance</SelectOption>
              </Select>
            </Field>
            <Field label="Location"><Input value={e.location} onChange={(ev) => update(i, "location", ev.target.value)} placeholder="Lahore / Remote" /></Field>
            <Field label="Start (YYYY-MM) *"><Input value={e.startDate} onChange={(ev) => update(i, "startDate", ev.target.value)} placeholder="2024-06" /></Field>
            <Field label="End (YYYY-MM)"><Input value={e.endDate} onChange={(ev) => update(i, "endDate", ev.target.value)} placeholder="2024-09" disabled={e.isCurrent} /></Field>
          </div>
          <label className="mt-3 flex cursor-pointer items-center gap-2 text-sm">
            <Checkbox checked={e.isCurrent} onCheckedChange={(v) => update(i, "isCurrent", v === true)} />
            I currently work here
          </label>
          <div className="mt-3">
            <Field label="What did you do?" hint={`${e.description.length}/1500 — achievements with numbers read best`}>
              <Textarea value={e.description} onChange={(ev) => update(i, "description", ev.target.value)} rows={3} maxLength={1500} placeholder="Built reusable React components; improved Lighthouse score from 62 to 91…" />
            </Field>
          </div>
        </div>
      ))}
    </div>
  );
}

function StepSkills({
  skills, setSkills, input, setInput, suggestions, addSkill,
}: {
  skills: { name: string; level: string }[];
  setSkills: React.Dispatch<React.SetStateAction<{ name: string; level: string }[]>>;
  input: string; setInput: (v: string) => void;
  suggestions: string[];
  addSkill: (name: string, level?: string) => void;
}) {
  const popular = ["JavaScript", "React", "Python", "HTML", "CSS", "SQL", "Node.js", "Communication", "Git", "Excel"];
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Skills</h2>
        <p className="text-muted-foreground text-sm">Add at least 3. These drive your job match scores.</p>
      </div>
      <div>
        <Label>Type a skill and press Enter</Label>
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && input.trim()) { e.preventDefault(); addSkill(input.trim()); }
          }}
          placeholder="e.g. React, Excel, SEO…"
          className="mt-1.5"
        />
        {suggestions.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {suggestions.map((s) => (
              <button key={s} onClick={() => addSkill(s)} className="rounded-full border border-primary/40 bg-accent px-2.5 py-1 text-xs font-medium text-accent-foreground hover:bg-accent/70 cursor-pointer">
                + {s}
              </button>
            ))}
          </div>
        )}
      </div>
      {skills.length === 0 ? (
        <div>
          <p className="text-muted-foreground text-xs">Popular right now:</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {popular.filter((p) => !skills.some((s) => s.name === p)).map((p) => (
              <button key={p} onClick={() => addSkill(p)} className="rounded-full border px-2.5 py-1 text-xs hover:bg-accent cursor-pointer">+ {p}</button>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          {skills.map((s, i) => (
            <div key={s.name} className="flex items-center gap-2 rounded-lg border p-2.5">
              <Badge variant="accent">{findTaxonomySkill(s.name)?.category ?? "Other"}</Badge>
              <span className="flex-1 text-sm font-medium">{s.name}</span>
              <Select value={s.level} onChange={(e) => setSkills((list) => list.map((k, idx) => (idx === i ? { ...k, level: e.target.value } : k)))} wrapperClassName="w-36">
                <SelectOption value="beginner">Beginner</SelectOption>
                <SelectOption value="intermediate">Intermediate</SelectOption>
                <SelectOption value="advanced">Advanced</SelectOption>
                <SelectOption value="expert">Expert</SelectOption>
              </Select>
              <button onClick={() => setSkills((list) => list.filter((_, idx) => idx !== i))} className="text-muted-foreground hover:text-destructive cursor-pointer" aria-label={`Remove ${s.name}`}>
                <X className="size-4" />
              </button>
            </div>
          ))}
        </div>
      )}
      <p className="text-muted-foreground text-xs">{skills.length} skill{skills.length === 1 ? "" : "s"} added · categories available: {SKILL_CATEGORIES.length}</p>
    </div>
  );
}

function StepProjects({ projects, setProjects, add }: { projects: { title: string; description: string; link: string; technologies: string[] }[]; setProjects: React.Dispatch<React.SetStateAction<{ title: string; description: string; link: string; technologies: string[] }[]>>; add: () => void }) {
  const update = (i: number, k: "title" | "description" | "link", value: string) =>
    setProjects((list) => list.map((p, idx) => (idx === i ? { ...p, [k]: value } : p)));
  const remove = (i: number) => setProjects((list) => list.filter((_, idx) => idx !== i));
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Projects</h2>
          <p className="text-muted-foreground text-sm">Personal, academic or professional — great for fresh graduates.</p>
        </div>
        <Button variant="outline" size="sm" onClick={add}><Plus className="size-4" /> Add</Button>
      </div>
      {projects.length === 0 && (
        <div className="rounded-lg border border-dashed p-6 text-center">
          <p className="text-muted-foreground text-sm">Final year project? Side project? Freelance work? Add it here.</p>
          <Button variant="outline" size="sm" className="mt-3" onClick={add}><Plus className="size-4" /> Add project</Button>
        </div>
      )}
      {projects.map((p, i) => (
        <div key={i} className="rounded-lg border p-4">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-sm font-medium">Project {i + 1}</p>
            <button onClick={() => remove(i)} className="text-muted-foreground hover:text-destructive cursor-pointer" aria-label="Remove"><Trash className="size-4" /></button>
          </div>
          <div className="space-y-3">
            <Field label="Title *"><Input value={p.title} onChange={(e) => update(i, "title", e.target.value)} placeholder="Campus Event Hub" /></Field>
            <Field label="Link"><Input value={p.link} onChange={(e) => update(i, "link", e.target.value)} placeholder="https://…" /></Field>
            <Field label="Technologies" hint="Comma-separated">
              <Input
                value={p.technologies.join(", ")}
                onChange={(e) => setProjects((list) => list.map((pp, idx) => (idx === i ? { ...pp, technologies: e.target.value.split(",").map((t) => t.trim()).filter(Boolean) } : pp)))}
                placeholder="React, Node.js, PostgreSQL"
              />
            </Field>
            <Field label="Description"><Textarea value={p.description} onChange={(e) => update(i, "description", e.target.value)} rows={3} placeholder="What it does, your role, the outcome…" /></Field>
          </div>
        </div>
      ))}
    </div>
  );
}

function StepPreferences({ prefs, setPrefs }: { prefs: Record<string, string | boolean | string[]>; setPrefs: React.Dispatch<React.SetStateAction<Record<string, string | boolean | string[]>>> }) {
  const set = <K extends keyof typeof prefs>(k: K, v: (typeof prefs)[K]) => setPrefs((p) => ({ ...p, [k]: v }));
  const toggleInList = (k: "preferredLocations" | "preferredCategories", value: string) => {
    const list = prefs[k] as string[];
    set(k, list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);
  };
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Job preferences</h2>
        <p className="text-muted-foreground text-sm">This powers your recommendations and alerts.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Target job title"><Input value={prefs.preferredJobTitle as string} onChange={(e) => set("preferredJobTitle", e.target.value)} placeholder="e.g. Frontend Developer" /></Field>
        <Field label="Experience level">
          <Select value={prefs.experienceLevel as string} onChange={(e) => set("experienceLevel", e.target.value)}>
            {EXPERIENCE_LEVELS.map((l) => <SelectOption key={l.value} value={l.value}>{l.label}</SelectOption>)}
          </Select>
        </Field>
        <Field label="Minimum expected salary (PKR/month)"><Input type="number" min={0} value={prefs.preferredSalaryMin as string} onChange={(e) => set("preferredSalaryMin", e.target.value)} placeholder="120000" /></Field>
        <Field label="Expected salary (max)"><Input type="number" min={0} value={prefs.preferredSalaryMax as string} onChange={(e) => set("preferredSalaryMax", e.target.value)} placeholder="220000" /></Field>
        <Field label="Preferred workplace">
          <Select value={prefs.preferredWorkplace as string} onChange={(e) => set("preferredWorkplace", e.target.value)}>
            <SelectOption value="any">{workplaceLabel("any")}</SelectOption>
            <SelectOption value="remote">Remote</SelectOption>
            <SelectOption value="hybrid">Hybrid</SelectOption>
            <SelectOption value="onsite">On-site</SelectOption>
          </Select>
        </Field>
      </div>
      <div>
        <Label>Preferred cities</Label>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {PAKISTAN_CITIES.slice(0, 12).map((c) => {
            const active = (prefs.preferredLocations as string[]).includes(c);
            return (
              <button key={c} onClick={() => toggleInList("preferredLocations", c)} className={cn("rounded-full border px-3 py-1 text-xs font-medium cursor-pointer transition-colors", active ? "border-primary bg-primary text-primary-foreground" : "hover:bg-accent")}>
                {c}
              </button>
            );
          })}
        </div>
      </div>
      <div>
        <Label>Job categories of interest</Label>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {JOB_CATEGORIES.map((c) => {
            const active = (prefs.preferredCategories as string[]).includes(c.value);
            return (
              <button key={c.value} onClick={() => toggleInList("preferredCategories", c.value)} className={cn("rounded-full border px-3 py-1 text-xs font-medium cursor-pointer transition-colors", active ? "border-primary bg-primary text-primary-foreground" : "hover:bg-accent")}>
                {c.label}
              </button>
            );
          })}
        </div>
      </div>
      <label className="flex cursor-pointer items-center gap-2 text-sm">
        <Checkbox checked={prefs.willingToRelocate as boolean} onCheckedChange={(v) => set("willingToRelocate", v === true)} />
        I&apos;m willing to relocate for the right role
      </label>
    </div>
  );
}

async function apiPut(path: string) {
  const { api } = await import("@/lib/client-api");
  return api(path, { method: "PUT" });
}
