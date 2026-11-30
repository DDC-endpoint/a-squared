import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { findProject, nextProject, projects } from "@/data/projects";
import ProjectView from "@/components/project/ProjectView";
import Footer from "@/components/Footer";

export const dynamicParams = false;

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = findProject(slug);
  if (!p) return {};
  return {
    title: p.name,
    description: `${p.name}: ${p.craft.toLowerCase()} for ${p.client}, ${p.year}. By asquared.`,
    openGraph: { images: [{ url: p.still, width: 2400, height: 1004 }] },
  };
}

export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = findProject(slug);
  if (!project) notFound();
  return (
    <>
      <main id="main">
        <ProjectView project={project} next={nextProject(slug)} />
      </main>
      <Footer />
    </>
  );
}
