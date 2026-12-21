/*
|-----------------------------------------
| setting up profile-form.tsx for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 21 December, 2026
|-----------------------------------------
*/

"use client";

import { useState, type FormEvent, type ReactNode } from "react";

import { authClient } from "@/app/api/lib/auth-client";
import { LoadingState } from "@/components/ui/loading-state";
import { profileFieldLimits, type Profile, type ProfileChanges, type ProfileField } from "@/lib/dashboard/profile";
import { useDashboardPermissions } from "@/lib/dashboard/use-dashboard-permissions";
import { useGetProfileQuery, useUpdateProfileMutation } from "@/redux/features/dashboard/profile/profileSlice";

import { ProfileSection, SaveRow, type Notice } from "./profile-section";

function errorMessage(error: unknown) {
  if (error && typeof error === "object" && "data" in error) {
    const data = error.data;
    if (data && typeof data === "object" && "error" in data && typeof data.error === "string") return data.error;
  }
  return "Could not save your changes. Please try again.";
}

type Editor = {
  profile: Profile;
  change: (field: ProfileField, value: string) => void;
  bind: (field: ProfileField) => {
    name: string;
    maxLength: number;
    value: string;
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
  };
};

type Fields = (editor: Editor) => ReactNode;

export function ProfileForm({ title, children }: { title: string; children: Fields }) {
  const { data: session, isPending, refetch: refreshSession } = authClient.useSession();
  const permissions = useDashboardPermissions("/dashboard/profile");
  const userId = session?.user.id;
  const { currentData, isLoading, isFetching, refetch } = useGetProfileQuery(userId ?? "", { skip: !userId });
  if (isPending || isLoading || (isFetching && !currentData) || (permissions.isLoading && !permissions.data))
    return <LoadingState label="Loading your profile" />;

  return (
    <ProfileSection title={title}>
      {userId && currentData ? (
        <EditorForm
          key={userId}
          userId={userId}
          saved={currentData.profile}
          canEdit={permissions.can("update")}
          refreshSession={refreshSession}
        >
          {children}
        </EditorForm>
      ) : (
        <div role="alert" className="space-y-3 text-sm text-stone-700">
          <p>Could not load your profile.</p>
          {userId && (
            <button className="secondary-button" onClick={() => void refetch()} type="button">
              Try again
            </button>
          )}
        </div>
      )}
    </ProfileSection>
  );
}

function EditorForm({
  userId,
  saved,
  canEdit,
  refreshSession,
  children,
}: {
  userId: string;
  saved: Profile;
  canEdit: boolean;
  refreshSession: () => void;
  children: Fields;
}) {
  const [changes, setChanges] = useState<ProfileChanges>({});
  const [notice, setNotice] = useState<Notice | null>(null);
  const [update, { isLoading }] = useUpdateProfileMutation();
  const profile = { ...saved, ...changes };

  function change(field: ProfileField, value: string) {
    setNotice(null);
    setChanges((current) => ({ ...current, [field]: value }));
  }

  const bind: Editor["bind"] = (field) => ({
    name: field,
    maxLength: profileFieldLimits[field],
    value: profile[field],
    onChange: (event) => change(field, event.target.value),
  });

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canEdit || isLoading || !Object.keys(changes).length) return;
    setNotice(null);
    try {
      await update({ userId, changes }).unwrap();
      setChanges({});
      setNotice({ message: "Changes saved." });
      refreshSession();
    } catch (error) {
      setNotice({ error: true, message: errorMessage(error) });
    }
  }

  return (
    <form onSubmit={save}>
      <fieldset disabled={!canEdit || isLoading} className="min-w-0">
        {children({ profile, change, bind })}
      </fieldset>
      {canEdit ? (
        <SaveRow
          label={isLoading ? "Saving…" : "Save changes"}
          disabled={isLoading || !Object.keys(changes).length}
          notice={notice}
        />
      ) : (
        <p className="mt-5 text-sm text-stone-600">You have read-only access to this profile.</p>
      )}
    </form>
  );
}
