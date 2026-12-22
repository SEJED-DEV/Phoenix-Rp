import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { getFormBySlug } from "@/lib/applications-db";
import { checkApplyEligibility } from "@/lib/applications-access";
import { ApplicationForm } from "@/components/ApplicationForm";

export const dynamicParams = true;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return { title: `Apply — ${slug.replaceAll("-", " ")}` };
}

export default async function DynamicApplyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const db = createAdminClient();
  const session = await getSession();
  const form = db ? await getFormBySlug(db, slug, true) : null;
  if (db && !form) notFound();
  const eligibility = db
    ? await checkApplyEligibility(db, form, session ? { userId: session.userId } : null)
    : { ok: false as const, reason: "unavailable" as const, message: "Applications are not available right now." };

  return (
    <main className="site-main apply-page">
      <section className="section">
        <div className="container apply-shell">
          {form ? (
            <ApplicationForm form={form} eligibility={eligibility} />
          ) : (
            <div className="card app-state">
              <p className="app-state-msg">This application is not available right now.</p>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
