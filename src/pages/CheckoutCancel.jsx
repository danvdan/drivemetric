export default function CheckoutCancel() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-white gap-4 p-6 text-center">
      <h1 className="text-xl font-black">Checkout canceled</h1>
      <p className="text-sm text-slate-500">
        You weren't charged. You can choose a plan again to subscribe.
      </p>
      <button
        onClick={() => (window.location.href = "/")}
        className="px-4 py-2 bg-black text-white text-sm font-semibold rounded-lg"
      >
        Back to plans
      </button>
    </div>
  );
}