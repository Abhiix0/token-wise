import { Ripple } from "@/components/visuals/ripple";
import { WorkloadEditor } from "@/components/optimizer/workload-editor";

export const metadata = { title: "Workload optimizer" };

export default function OptimizerPage() {
  return (
    <div className="screen">
      <Ripple placement="optimizer"/>
      <div className="shell">
        <div className="screen-intro">
          <p className="eyebrow pill">LLM workload optimizer</p>
          <h1 className="screen-heading">What are you <em>building</em>?</h1>
          <p className="lede">Describe your LLM workload in plain English or enter the details yourself.</p>
        </div>
        <WorkloadEditor/>
      </div>
    </div>
  );
}
