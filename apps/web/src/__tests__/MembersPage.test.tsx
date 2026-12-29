import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/api-client", () => ({
  apiClient: vi.fn(),
  API_BASE_URL: "http://localhost:8000",
}));

vi.mock("next/navigation", () => ({
  useParams: () => ({ familyId: "fam-1" }),
}));

import MembersPage from "@/app/(app)/families/[familyId]/members/page";
import { apiClient } from "@/lib/api-client";
import { useAuthStore } from "@/stores/auth-store";

const mockApiClient = apiClient as ReturnType<typeof vi.fn>;

function member(name: string, role: string, is_admin: boolean) {
  return {
    id: `member-${name}`,
    user_id: name,
    username: name,
    email: `${name}@example.com`,
    avatar_url: null,
    role,
    is_admin,
    joined_at: "2026-01-01T00:00:00Z",
  };
}

async function renderAs(userId: string) {
  useAuthStore.setState({
    user: {
      id: userId,
      email: `${userId}@example.com`,
      username: userId,
      avatar_url: null,
      auth_provider: "local",
      is_active: true,
      created_at: "2026-01-01T00:00:00Z",
    },
  });
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  render(
    <QueryClientProvider client={queryClient}>
      <MembersPage />
    </QueryClientProvider>,
  );
  await screen.findByText("Manage Members");
}

const patchCalls = () =>
  mockApiClient.mock.calls.filter(([, options]) => options?.method === "PATCH");

describe("MembersPage: Make admin", () => {
  beforeEach(() => {
    mockApiClient.mockReset();
    mockApiClient.mockResolvedValue({
      id: "fam-1",
      name: "Test Family",
      parent_role_name: "Parent",
      child_role_name: "Child",
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
      member_count: 3,
      members: [
        member("alex", "parent", true),
        member("sam", "parent", false),
        member("kid", "child", false),
      ],
    });
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    useAuthStore.setState({ user: null });
  });

  it("lets an admin promote a non-admin parent, but not a child", async () => {
    vi.stubGlobal("confirm", vi.fn(() => true));
    await renderAs("alex");

    // getByRole throws on multiple matches, so this is sam's button only
    fireEvent.click(screen.getByRole("button", { name: "Make admin" }));

    await waitFor(() => expect(patchCalls()).toHaveLength(1));
    expect(patchCalls()[0]).toEqual([
      "/v1/families/fam-1/members/sam",
      { method: "PATCH", body: { role: "parent", is_admin: true } },
    ]);
  });

  it("does nothing when the confirmation is cancelled", async () => {
    const confirm = vi.fn(() => false);
    vi.stubGlobal("confirm", confirm);
    await renderAs("alex");

    fireEvent.click(screen.getByRole("button", { name: "Make admin" }));

    expect(confirm).toHaveBeenCalledOnce();
    expect(patchCalls()).toHaveLength(0);
  });

  it("hides the button from non-admins", async () => {
    await renderAs("sam");
    expect(screen.queryByRole("button", { name: "Make admin" })).toBeNull();
  });
});
