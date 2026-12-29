import Link from "next/link";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gray-50 p-4">
      {children}
      <footer className="mt-8 text-center text-xs text-gray-400">
        <Link href="/privacy" className="hover:text-gray-600">
          Privacy Policy
        </Link>
        <span className="mx-2">·</span>
        <Link href="/terms" className="hover:text-gray-600">
          Terms of Service
        </Link>
      </footer>
    </main>
  );
}
