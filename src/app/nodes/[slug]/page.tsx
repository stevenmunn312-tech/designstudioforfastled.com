import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import {
  findNode,
  nodeAssets,
  nodeCategory,
  nodeNeighbours,
  type ReferencePart,
  type ReferencePort,
} from "@/lib/node-reference";

type NodePageProps = {
  params: Promise<{ slug: string }>;
};

// Rendered per request, like the project pages: the Cloudflare worker has no
// incremental cache, so prerendered pages never reach it.
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: NodePageProps): Promise<Metadata> {
  const node = findNode((await params).slug);
  if (!node) return {};
  return { title: `${node.label} node`, description: node.description };
}

function PortList({ title, ports, empty }: { title: string; ports: ReferencePort[]; empty: string }) {
  return (
    <section className="node-panel">
      <h2>{title}</h2>
      {ports.length === 0 ? <p className="node-panel-empty">{empty}</p> : (
        <dl className="node-ports">
          {ports.map((port) => (
            <div key={port.id}>
              <dt><i style={{ background: port.color }} aria-hidden="true" />{port.label} <code>{port.dataType}</code></dt>
              <dd>{port.description}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}

function PartList({ heading, parts }: { heading: string; parts: ReferencePart[] }) {
  return (
    <section className="node-section">
      <h2>{heading}</h2>
      <ul className="node-parts">
        {parts.map((part) => (
          <li key={part.label}>
            <b>{part.label}</b>{part.manufacturer && <span> · {part.manufacturer}</span>}
            {part.summary && <p>{part.summary}</p>}
            {part.wiringNote && <p>{part.wiringNote}</p>}
            {(part.logicVoltage || part.limits.length > 0) && (
              <p className="node-part-facts">{[part.logicVoltage && `Logic ${part.logicVoltage}`, ...part.limits].filter(Boolean).join(" · ")}</p>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

export default async function NodePage({ params }: NodePageProps) {
  const node = findNode((await params).slug);
  if (!node) notFound();
  const category = nodeCategory(node.category);
  const { previous, next } = nodeNeighbours(node.slug);
  const { example } = node;

  return (
    <>
      <SiteHeader />
      <main className="shell node-detail" style={{ "--bank": category.color } as React.CSSProperties}>
        <Link className="text-link detail-back" href={`/nodes#${category.id}`}>
          <ArrowLeft size={15} aria-hidden="true" /> Node Reference · {category.label}
        </Link>

        <header className="node-heading">
          <p className="node-eyebrow"><i aria-hidden="true" />{node.subcategory ?? category.label} <code>{node.code}</code></p>
          <h1>{node.label}</h1>
          <p className="node-description">{node.description}</p>
          <p className="node-counts">{node.counts}</p>
        </header>

        <div className="node-intro">
          <figure className="node-card-figure">
            {/* eslint-disable-next-line @next/next/no-img-element -- generated SVG, served as-is */}
            <img src={nodeAssets.card(node)} alt={`${node.label} node as it appears on the canvas`} />
          </figure>
          <section className="node-overview" aria-labelledby="node-overview">
            <h2 id="node-overview">Overview</h2>
            {node.overview.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          </section>
        </div>

        {node.steps && (
          <section className="node-section">
            <h2>Set up and connect</h2>
            <ol className="project-steps node-steps">
              {node.steps.map((step) => <li key={step}>{step}</li>)}
            </ol>
          </section>
        )}

        {node.parts && <PartList heading="Parts for this node" parts={node.parts} />}
        {node.accessories && <PartList heading={node.accessories.heading} parts={node.accessories.parts} />}

        <div className="node-port-row">
          <PortList title="Inputs" ports={node.inputs} empty={node.inputsEmpty} />
          <PortList title="Outputs" ports={node.outputs} empty="None — this node ends its chain." />
        </div>

        {node.optional && (
          <section className="node-panel">
            <h2>Optional inputs</h2>
            <p className="node-panel-lead">{node.optional.lead}</p>
            {node.optional.named.length > 0 && (
              <ul className="node-chips">
                {node.optional.named.map((socket) => (
                  <li key={socket.label}><i style={{ background: socket.color }} aria-hidden="true" />{socket.label}</li>
                ))}
              </ul>
            )}
            {node.optional.described.length > 0 && (
              <dl className="node-ports">
                {node.optional.described.map((port) => (
                  <div key={port.id}>
                    <dt><i style={{ background: port.color }} aria-hidden="true" />{port.label} <code>{port.dataType}</code></dt>
                    <dd>{port.description}</dd>
                  </div>
                ))}
              </dl>
            )}
          </section>
        )}

        <section className="node-panel">
          <h2>Properties</h2>
          {node.propertyGroups.length === 0 ? (
            <p className="node-panel-empty">No settings. Everything this node does comes through its sockets.</p>
          ) : node.propertyGroups.map((group) => (
            <div className="node-property-group" key={group.label}>
              <h3>{group.label}</h3>
              <dl className="node-properties">
                {group.items.map((item) => (
                  <div key={item.label}>
                    <dt>{item.label} <span>Default: {item.default}</span></dt>
                    <dd>{item.description}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
          {node.propertyNote && <p className="node-panel-note">{node.propertyNote}</p>}
        </section>

        <section className="node-example" aria-labelledby="node-example">
          <p className="node-kicker">Example</p>
          <h2 id="node-example">{example.title}</h2>
          <p className="node-path">{example.path}</p>
          <figure className="node-graph">
            {/* eslint-disable-next-line @next/next/no-img-element -- generated SVG, served as-is */}
            <img src={nodeAssets.graph(node)} alt={`Example graph on the canvas: ${example.path}`} loading="lazy" />
          </figure>
          <div className="node-example-copy">
            <div>
              <h3>How it works</h3>
              <p>{example.explanation}</p>
            </div>
            <div>
              <h3>{example.workflow ? "What changes" : "What you should see"}</h3>
              <p>{example.previewDescription}</p>
            </div>
            <figure className="node-preview">
              {example.workflow ? (
                <div className="node-outcome">
                  <span>Workflow</span>
                  <b>{node.label}</b>
                  <p>{example.outcome}</p>
                </div>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element -- generated SVG, served as-is
                <img src={nodeAssets.preview(node)} alt={`The LED preview of the ${node.label} example`} loading="lazy" />
              )}
            </figure>
          </div>
          <p className="node-try">Try it in the app: Help › Node Reference › {node.label} › Try it live.</p>
        </section>

        <nav className="project-pager" aria-label="More nodes">
          {previous ? (
            <Link href={`/nodes/${previous.slug}`} rel="prev">
              <span><ArrowLeft size={14} aria-hidden="true" /> Previous</span>
              <strong>{previous.label}</strong>
            </Link>
          ) : <span />}
          {next && (
            <Link className="project-pager-next" href={`/nodes/${next.slug}`} rel="next">
              <span>Next <ArrowRight size={14} aria-hidden="true" /></span>
              <strong>{next.label}</strong>
            </Link>
          )}
        </nav>
      </main>
      <SiteFooter />
    </>
  );
}
