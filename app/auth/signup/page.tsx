import SignupForm from "@/components/auth/SignupForm";

export default function SignupPage() {
  return (
    <main className="min-h-screen bg-[#030303] text-white">
      <div className="pointer-events-none fixed inset-0 bg-[linear-gradient(rgba(234,7,7,0.09)_1px,transparent_1px),linear-gradient(90deg,rgba(255,20,50,0.03)_1px,transparent_1px)] bg-[size:42px_42px]" />

      <div className="relative flex min-h-screen items-center justify-center px-5 py-10">
        <SignupForm />
      </div>
    </main>
  );
}