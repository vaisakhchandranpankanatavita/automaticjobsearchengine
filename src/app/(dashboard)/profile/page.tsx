import { prisma } from "@/lib/prisma";
import { ProfileForm, type ProfileFormValues } from "@/components/profile/profile-form";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const profile = await prisma.masterResumeProfile.findFirst();

  const initial: ProfileFormValues = {
    fullName: profile?.fullName ?? "",
    email: profile?.email ?? "",
    phone: profile?.phone ?? "",
    location: profile?.location ?? "",
    summary: profile?.summary ?? "",
    skills: profile?.skills.join(", ") ?? "",
    experienceJson: profile ? JSON.stringify(profile.experienceJson, null, 2) : "[]",
    educationJson: profile ? JSON.stringify(profile.educationJson, null, 2) : "[]",
    linksJson: profile?.linksJson ? JSON.stringify(profile.linksJson, null, 2) : "",
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-neutral-900">Master resume profile</h1>
        <p className="text-sm text-neutral-500">
          This is the source data used to tailor a resume and cover letter for each job.
        </p>
      </div>

      <ProfileForm initial={initial} />
    </div>
  );
}
