import { redirect } from "next/navigation";

export default function RegistrationFormsPage() {
  redirect("/admin/beasiswa?tab=program&panel=pendaftaran");
}
