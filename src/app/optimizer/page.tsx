import { catalog } from "@/lib/catalog/catalog";
import { Ripple } from "@/components/visuals/ripple";
import { WorkloadEditor } from "@/components/optimizer/workload-editor";
import { listActiveProviders, listAvailableModels } from "@/lib/catalog/queries";

export const metadata = { title: "Workload optimizer" };

export default function OptimizerPage() {
  const providers = listActiveProviders().map((provider) => ({
    ...provider,
    models: listAvailableModels(provider.id).map(({ id, name, provider, availability, capabilities }) => ({
      id, name, provider, availability,
      capabilities: { context: capabilities.context, contextKind: capabilities.contextKind,
        maxInput: capabilities.maxInput, maxOutput: capabilities.maxOutput },
    })),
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
        <WorkloadEditor providers={providers} catalogVersion={catalog.version}/>
      </div>
    </div>
  );
}
