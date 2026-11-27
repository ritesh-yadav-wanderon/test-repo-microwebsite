import PayDuesPageClient from "./PayDuesPageClient";

export default async function PayDuesPage({
  params,
}: {
  params: Promise<{ ref: string }>;
}) {
  const { ref } = await params;
  return <PayDuesPageClient refParam={ref} />;
}
