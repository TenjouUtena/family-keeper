"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { apiClient } from "@/lib/api-client";
import { useAuthStore } from "@/stores/auth-store";

export default function SettingsPage() {
  const router = useRouter();
  const { user, clearAuth } = useAuthStore();
  const [showConfirm, setShowConfirm] = useState(false);
  const [confirmText, setConfirmText] = useState("");

  const deleteAccountMutation = useMutation({
    mutationFn: () =>
      apiClient<{ message: string }>("/v1/users/me", { method: "DELETE" }),
    onSuccess: () => {
      clearAuth();
      router.push("/login");
    },
  });

  const canDelete = confirmText === "DELETE";

  return (
    <div className="mx-auto max-w-2xl p-6 pb-24">
      <h1 className="text-2xl font-bold text-gray-900">Account Settings</h1>
      <p className="mt-1 text-gray-600">Manage your account and data</p>

      {/* Profile Info */}
      <Card className="mt-6">
        <CardHeader>
          <h2 className="text-lg font-semibold text-gray-900">Profile</h2>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <span className="text-sm font-medium text-gray-500">Email</span>
            <p className="text-gray-900">{user?.email}</p>
          </div>
          <div>
            <span className="text-sm font-medium text-gray-500">Username</span>
            <p className="text-gray-900">{user?.username}</p>
          </div>
          <div>
            <span className="text-sm font-medium text-gray-500">
              Sign-in method
            </span>
            <p className="text-gray-900 capitalize">
              {user?.auth_provider ?? "local"}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Legal */}
      <Card className="mt-6">
        <CardHeader>
          <h2 className="text-lg font-semibold text-gray-900">Legal</h2>
        </CardHeader>
        <CardContent className="space-y-2">
          <Link
            href="/privacy"
            className="block text-indigo-600 hover:text-indigo-500"
          >
            Privacy Policy
          </Link>
          <Link
            href="/terms"
            className="block text-indigo-600 hover:text-indigo-500"
          >
            Terms of Service
          </Link>
          <a
            href="mailto:support@familykeeper.app"
            className="block text-indigo-600 hover:text-indigo-500"
          >
            Contact Support
          </a>
        </CardContent>
      </Card>

      {/* Danger Zone */}
      <Card className="mt-6 border-red-200">
        <CardHeader>
          <h2 className="text-lg font-semibold text-red-600">Danger Zone</h2>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-gray-600">
            Permanently delete your account and profile. This action cannot be
            undone. Google access will be revoked and your family memberships
            removed. Lists, schedules, and photos you added to a family will
            stay with that family but will no longer be linked to your account.
            See our{" "}
            <Link href="/privacy" className="underline hover:text-gray-900">
              Privacy Policy
            </Link>{" "}
            for details.
          </p>

          {!showConfirm ? (
            <Button
              variant="secondary"
              className="mt-4 border-red-300 text-red-600 hover:bg-red-50"
              onClick={() => setShowConfirm(true)}
            >
              Delete Account
            </Button>
          ) : (
            <div className="mt-4 space-y-3 rounded-lg border border-red-200 bg-red-50 p-4">
              <p className="text-sm font-medium text-red-800">
                Type <strong>DELETE</strong> to confirm account deletion:
              </p>
              <input
                type="text"
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                className="w-full rounded-lg border border-red-300 px-3 py-2 text-sm focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500"
                placeholder="Type DELETE to confirm"
                autoComplete="off"
              />
              {deleteAccountMutation.error && (
                <p className="text-sm text-red-600">
                  {deleteAccountMutation.error.message}
                </p>
              )}
              <div className="flex gap-3">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setShowConfirm(false);
                    setConfirmText("");
                  }}
                >
                  Cancel
                </Button>
                <button
                  disabled={!canDelete || deleteAccountMutation.isPending}
                  onClick={() => deleteAccountMutation.mutate()}
                  className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-red-700 disabled:opacity-50"
                >
                  {deleteAccountMutation.isPending
                    ? "Deleting..."
                    : "Permanently Delete Account"}
                </button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
