import { ArrowUpRight, Briefcase, FileText, MapPin, Search, UserRound } from "lucide-react";

/** Decorative, fictional UI preview: it contains no candidate metrics or vacancy claims. */
export function HeroShowcase() {
  return (
    <div className="hero-stage" aria-hidden="true">
      <div className="hero-aura" />
      <div className="hero-orbit hero-orbit-one" />
      <div className="hero-orbit hero-orbit-two" />
      <div className="hero-workspace">
        <div className="hero-windowbar">
          <div className="hero-window-dots"><i /><i /><i /></div>
          <span>JOBPILOT WORKSPACE</span>
          <span className="hero-preview-label">PREVIEW</span>
        </div>

        <div className="hero-workspace-body">
          <div className="hero-workspace-heading">
            <div>
              <span className="hero-kicker">YOUR CAREER, IN VIEW</span>
              <h2>Plan your next move</h2>
            </div>
            <div className="hero-avatar"><span>JP</span></div>
          </div>

          <div className="hero-search-preview">
            <Search className="size-4" />
            <span>Role, skill, or company</span>
            <span className="hero-search-key">SEARCH</span>
          </div>

          <div className="hero-workflow">
            <div className="hero-workflow-line" />
            <div className="hero-workflow-step hero-workflow-active">
              <span className="hero-step-icon"><UserRound /></span>
              <span><b>Profile</b><small>Set your direction</small></span>
              <span className="hero-step-number">01</span>
            </div>
            <div className="hero-workflow-step">
              <span className="hero-step-icon"><Briefcase /></span>
              <span><b>Explore roles</b><small>Compare the details</small></span>
              <span className="hero-step-number">02</span>
            </div>
            <div className="hero-workflow-step">
              <span className="hero-step-icon"><FileText /></span>
              <span><b>Prepare</b><small>Keep applications moving</small></span>
              <span className="hero-step-number">03</span>
            </div>
          </div>

          <div className="hero-workspace-footer">
            <span><span className="hero-live-dot" /> One place for your search</span>
            <ArrowUpRight />
          </div>
        </div>
      </div>

      <div className="hero-float-card hero-float-role">
        <span className="hero-float-icon hero-float-blue"><Briefcase /></span>
        <span><b>Job discovery</b><small>Search by role or skill</small></span>
        <ArrowUpRight className="hero-float-arrow" />
      </div>

      <div className="hero-float-card hero-float-location">
        <span className="hero-float-icon hero-float-violet"><MapPin /></span>
        <span><b>Built for Pakistan</b><small>Local career context</small></span>
      </div>
    </div>
  );
}
