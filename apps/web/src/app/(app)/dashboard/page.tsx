"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import { useFamilies } from "@/hooks/useFamilies";
import { useAuthStore } from "@/stores/auth-store";

export default function DashboardPage() {
  const { user } = useAuthStore();
  const { logoutMutation } = useAuth();
  const { data: families, isLoading } = useFamilies();

  return (
    <div className="mx-auto max-w-4xl p-6 pb-24">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Welcome, {user?.username}
          </h1>
          <p className="mt-1 text-gray-600">Your family dashboard</p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/settings" title="Account Settings">
            <Button variant="ghost" size="sm">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.325.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 0 1 1.37.49l1.296 2.247a1.125 1.125 0 0 1-.26 1.431l-1.003.827c-.293.241-.438.613-.43.992a7.723 7.723 0 0 1 0 .255c-.008.378.137.75.43.991l1.004.827c.424.35.534.955.26 1.43l-1.298 2.247a1.125 1.125 0 0 1-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.47 6.47 0 0 1-.22.128c-.331.183-.581.495-.644.869l-.213 1.281c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.019-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 0 1-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 0 1-1.369-.49l-1.297-2.247a1.125 1.125 0 0 1 .26-1.431l1.004-.827c.292-.24.437-.613.43-.991a6.932 6.932 0 0 1 0-.255c.007-.38-.138-.751-.43-.992l-1.004-.827a1.125 1.125 0 0 1-.26-1.43l1.297-2.247a1.125 1.125 0 0 1 1.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.086.22-.128.332-.183.582-.495.644-.869l.214-1.28Z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
              </svg>
            </Button>
          </Link>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => logoutMutation.mutate()}
            loading={logoutMutation.isPending}
          >
            Sign out
          </Button>
        </div>
      </div>

      <div className="mt-8">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">My Families</h2>
          <Link href="/families">
            <Button variant="ghost" size="sm">
              View All
            </Button>
          </Link>
        </div>

        {isLoading ? (
          <div className="mt-4 flex justify-center">
            <div className="h-6 w-6 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
          </div>
        ) : !families?.length ? (
          <Card className="mt-4">
            <CardContent className="py-8 text-center">
              <p className="text-gray-500">
                You haven&apos;t joined any families yet.
              </p>
              <div className="mt-4 flex justify-center gap-3">
                <Link href="/families/join">
                  <Button variant="secondary" size="sm">
                    Join Family
                  </Button>
                </Link>
                <Link href="/families/new">
                  <Button size="sm">Create Family</Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {families.map((family) => (
              <Link key={family.id} href={`/families/${family.id}`}>
                <Card className="h-full transition-shadow hover:shadow-md">
                  <CardContent>
                    <h3 className="font-semibold text-gray-900">
                      {family.name}
                    </h3>
                    <p className="mt-1 text-sm text-gray-500">
                      {family.member_count}{" "}
                      {family.member_count === 1 ? "member" : "members"}
                    </p>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
