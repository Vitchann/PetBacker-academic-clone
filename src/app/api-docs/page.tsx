import type { Metadata } from "next";
import { SwaggerView } from "@/frontend/components/swagger-view";
import { PageHeader } from "@/frontend/components/ui";

export const metadata: Metadata = { title: "API documentation" };

export default function ApiDocsPage() {
  return (
    <div className="shell py-7 md:py-10">
      <PageHeader title="API documentation">
        Try the endpoints from this page. Log in first with <strong>POST /auth/login</strong>; the browser keeps the session cookie. No real money or card data is used.
      </PageHeader>
      <SwaggerView />
    </div>
  );
}
