"use client";

import Link from "next/link";
import { Search } from "lucide-react";
import { useDeferredValue, useState } from "react";

export interface DirectoryNode {
  slug: string;
  label: string;
  code: string;
  description: string;
  subcategory: string | null;
  /** Lower-case text the search matches against: label, type, ports, properties. */
  haystack: string;
}

export interface DirectoryCategory {
  id: string;
  label: string;
  color: string;
  nodes: DirectoryNode[];
}

/** The node index: every category's nodes, narrowed by a search box. */
export function NodeDirectory({ categories, total }: { categories: DirectoryCategory[]; total: number }) {
  const [query, setQuery] = useState("");
  const search = useDeferredValue(query.trim().toLowerCase());
  const visible = categories
    .map((category) => ({ ...category, nodes: category.nodes.filter((node) => !search || node.haystack.includes(search)) }))
    .filter((category) => category.nodes.length > 0);
  const count = visible.reduce((sum, category) => sum + category.nodes.length, 0);

  return (
    <>
      <div className="node-controls">
        <nav className="node-bank-links" aria-label="Node categories">
          {categories.map((category) => (
            <a href={`#${category.id}`} key={category.id} style={{ "--bank": category.color } as React.CSSProperties}>
              <i aria-hidden="true" />{category.label} <span>{category.nodes.length}</span>
            </a>
          ))}
        </nav>
        <label className="search-field">
          <Search size={16} aria-hidden="true" />
          <span className="sr-only">Search nodes by name, port or property</span>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search nodes" type="search" />
        </label>
      </div>
      <p className="gallery-count" role="status">{search ? `${count} of ${total} nodes` : `${total} nodes`}</p>

      {visible.length === 0 ? (
        <div className="empty-state">
          <h2>No nodes match “{query.trim()}”.</h2>
          <button className="text-link" type="button" onClick={() => setQuery("")}>Show all {total} nodes</button>
        </div>
      ) : visible.map((category) => (
        <section
          className="node-bank"
          aria-labelledby={`bank-${category.id}`}
          id={category.id}
          key={category.id}
          style={{ "--bank": category.color } as React.CSSProperties}
        >
          <h2 id={`bank-${category.id}`}><i aria-hidden="true" />{category.label} <span>{category.nodes.length}</span></h2>
          <ul className="node-list">
            {category.nodes.map((node) => (
              <li key={node.slug}>
                <Link className="node-entry" href={`/nodes/${node.slug}`}>
                  <span className="node-entry-top"><b>{node.label}</b><code>{node.code}</code></span>
                  {node.subcategory && <small>{node.subcategory}</small>}
                  <span className="node-entry-description">{node.description}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
