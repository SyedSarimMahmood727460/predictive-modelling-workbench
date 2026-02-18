import Link from "next/link";

import { HeroNav } from "@/components/hero-nav";
import { ModelWorkbench } from "@/components/model-workbench";

export default function WorkbenchPage() {
  return (
    <div className="page-grid">
      <section className="hero">
        <HeroNav active="workbench" />
        <p className="eyebrow">Model workbench</p>
        <h1>Build, compare, and run predictive models across datasets.</h1>
        <p className="hero-copy">
          Select a model, tune run configuration, evaluate diagnostics, and iterate with
          confidence using one streamlined workbench.
        </p>
        <div className="hero-actions">
          <Link className="action-button" href="/database">
            Open Database
          </Link>
        </div>
      </section>
      <ModelWorkbench />
    </div>
  );
}
