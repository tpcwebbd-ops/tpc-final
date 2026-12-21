/*
|-----------------------------------------
| setting up profileSlice.ts for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 14 August, 2026
|-----------------------------------------
*/

import type { Profile, ProfileChanges } from "@/lib/dashboard/profile";
import { apiSlice } from "@/redux/api/apiSlice";

export const profileApi = apiSlice.injectEndpoints({
  endpoints: (build) => ({
    getProfile: build.query<{ profile: Profile }, string>({
      query: () => "profile/v1",
      providesTags: ["Profile"],
      keepUnusedDataFor: 0,
    }),
    updateProfile: build.mutation<{ profile: ProfileChanges }, { userId: string; changes: ProfileChanges }>({
      query: ({ changes }) => ({ url: "profile/v1", method: "PATCH", body: changes }),
      async onQueryStarted({ userId }, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(
            profileApi.util.updateQueryData("getProfile", userId, (draft) => {
              Object.assign(draft.profile, data.profile);
            }),
          );
        } catch {
          // The form keeps its draft and displays the server error.
        }
      },
    }),
  }),
});

export const { useGetProfileQuery, useUpdateProfileMutation } = profileApi;
