import type { Metadata } from "next";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { NodeDirectory, type DirectoryCategory } from "@/components/node-directory";
import { nodeArticles, nodeCategories, nodeReferenceAppVersion, nodesIn } from "@/lib/node-reference";

export const metadata: Metadata = {
  title: "Node Reference",
  description: `Every node in Design Studio for FastLED ${nodeReferenceAppVersion}: what it does, its inputs, outputs and properties, and a worked example with the LED result.`,
};

export default function NodesPage() {
  // Only what the index shows and searches goes to the browser, not whole articles.
  const categories: DirectoryCategory[] = nodeCategories.map((category) => ({
    id: category.id,
    label: category.label,
    color: category.color,
    nodes: nodesIn(category).map((node) => ({
      slug: node.slug,
      label: node.label,
      code: node.code,
      description: node.description,
      subcategory: node.subcategory,
      haystack: [
        node.label,
        node.type,
        category.label,
        node.subcategory ?? "",
        node.description,
        ...node.inputs.map((port) => `${port.label} ${port.dataType}`),
        ...node.outputs.map((port) => `${port.label} ${port.dataType}`),
        ...node.propertyGroups.flatMap((group) => group.items.map((item) => item.label)),
      ].join(" ").toLowerCase(),
    })),
  }));

  return (
    <>
      <SiteHeader />
      <main className="shell nodes-page">
        <div className="page-masthead">
          <h1>Node Reference. <em>Every node, its sockets and a worked example.</em></h1>
          <p>
            The same patch manual the app opens from Help, for Design Studio for FastLED {nodeReferenceAppVersion}. Each page says what a node does, what its inputs, outputs and properties mean, and shows an example graph with the LED result it makes.
          </p>
        </div>
        <NodeDirectory categories={categories} total={nodeArticles.length} />
      </main>
      <SiteFooter />
    </>
  );
}
