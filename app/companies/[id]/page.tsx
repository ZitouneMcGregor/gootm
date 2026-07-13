import { notFound } from "next/navigation";
import { getCompany, getRelationsForCompany, getNodeOptions } from "@/lib/queries";
import { CompanyDetail } from "@/components/companies/CompanyDetail";

export const dynamic = "force-dynamic";

export default async function CompanyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [company, relations, nodes] = await Promise.all([
    getCompany(id),
    getRelationsForCompany(id),
    getNodeOptions(),
  ]);
  if (!company) notFound();

  const companyNodeId = company.graphNodes[0]?.id;

  return (
    <CompanyDetail
      company={company}
      relations={relations}
      nodes={nodes}
      companyNodeId={companyNodeId}
    />
  );
}
