import { Ripple } from "@/components/visuals/ripple";
import { WorkloadEditor } from "@/components/optimizer/workload-editor";
import { listActiveProviders, listAvailableModels } from "@/lib/catalog/queries";

export const metadata = { title: "Workload optimizer" };

export default function OptimizerPage() {
  const providers = listActiveProviders().map((provider) => ({
    ...provider,
    models: listAvailableModels(provider.id).map(({ id, name }) => ({ id, name })),
  }));

  return (
    <div className="screen">
      <Ripple placement="optimizer"/>
      <div className="shell">
        <div className="screen-intro">
          <p className="eyebrow pill">LLM workload optimizer</p>
          <h1 className="screen-heading">What are you <em>building</em>?</h1>
          <p className="lede">Describe your LLM workload in plain English or enter the details yourself.</p>
        </div>
        <WorkloadEditor providers={providers}/>
      </div>
    </div>
  );
}
