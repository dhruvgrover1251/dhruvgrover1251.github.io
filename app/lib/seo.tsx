import type { Metadata } from "next";
import { AUTHOR, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "./site";

export type Post = {
  slug: string;
  series: string;
  title: string;
  description: string;
  date: string;
  dateLabel: string;
  updated?: string;
  tags: string[];
};

export const postUrl = (slug: string) => `${SITE_URL}/blog/${slug}`;

const person = {
  "@type": "Person",
  "@id": `${SITE_URL}/#person`,
  name: AUTHOR.name,
  url: AUTHOR.url,
  jobTitle: AUTHOR.jobTitle,
  worksFor: { "@type": "Organization", name: AUTHOR.worksFor },
  alumniOf: { "@type": "CollegeOrUniversity", name: AUTHOR.alumniOf },
  sameAs: AUTHOR.sameAs,
  knowsAbout: AUTHOR.knowsAbout,
};

// Home page: who this is, and the site itself.
export const homeJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    { ...person, description: SITE_DESCRIPTION },
    { "@type": "WebSite", "@id": `${SITE_URL}/#website`, url: SITE_URL, name: SITE_NAME, description: SITE_DESCRIPTION, publisher: { "@id": `${SITE_URL}/#person` }, inLanguage: "en" },
    { "@type": "ProfilePage", url: SITE_URL, mainEntity: { "@id": `${SITE_URL}/#person` } },
  ],
};

export function blogJsonLd(posts: Post[]) {
  return {
    "@context": "https://schema.org",
    "@type": "Blog",
    "@id": `${SITE_URL}/blog#blog`,
    url: `${SITE_URL}/blog`,
    name: `${SITE_NAME}'s blog`,
    author: { "@id": `${SITE_URL}/#person` },
    blogPost: posts.map((p) => ({ "@type": "BlogPosting", headline: p.title, url: postUrl(p.slug), datePublished: p.date })),
  };
}

export function postJsonLd(p: Post, opts: { about: string[]; prerequisite?: Post; partOf?: string }) {
  const url = postUrl(p.slug);
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "TechArticle",
        "@id": `${url}#article`,
        headline: p.title,
        description: p.description,
        url,
        mainEntityOfPage: url,
        image: { "@type": "ImageObject", url: `${url}/og.png`, width: 1200, height: 630 },
        datePublished: p.date,
        dateModified: p.updated ?? p.date,
        author: person,
        publisher: { "@id": `${SITE_URL}/#person` },
        keywords: p.tags.join(", "),
        about: opts.about.map((name) => ({ "@type": "Thing", name })),
        proficiencyLevel: "Beginner",
        inLanguage: "en",
        isPartOf: opts.partOf ? { "@type": "CreativeWorkSeries", name: opts.partOf } : undefined,
        ...(opts.prerequisite ? { dependencies: `Read first: ${opts.prerequisite.title} (${postUrl(opts.prerequisite.slug)})` } : {}),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Blog", item: `${SITE_URL}/blog` },
          { "@type": "ListItem", position: 3, name: p.title, item: url },
        ],
      },
    ],
  };
}

export function postMetadata(p: Post): Metadata {
  const url = `/blog/${p.slug}`;
  return {
    // Post titles are already long and specific, so skip the " | Dhruv Grover" suffix.
    title: { absolute: p.title },
    description: p.description,
    keywords: p.tags,
    authors: [{ name: AUTHOR.name, url: SITE_URL }],
    alternates: { canonical: url, types: { "application/rss+xml": [{ url: "/feed.xml", title: "Dhruv Grover's blog" }] } },
    openGraph: {
      type: "article",
      url,
      title: p.title,
      description: p.description,
      siteName: SITE_NAME,
      publishedTime: p.date,
      modifiedTime: p.updated ?? p.date,
      authors: [SITE_URL],
      tags: p.tags,
      images: [{ url: `${url}/og.png`, width: 1200, height: 630, alt: p.title }],
    },
    twitter: { card: "summary_large_image", title: p.title, description: p.description, images: [`${url}/og.png`] },
  };
}

export function JsonLd({ data }: { data: object }) {
  // JSON.stringify output is safe inside a script tag once "<" is escaped.
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
