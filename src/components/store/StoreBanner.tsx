const StoreBanner = () => {
  return (
    <section className="w-full bg-gradient-to-r from-[hsl(var(--primary))] to-[hsl(var(--primary))] py-32 relative overflow-hidden">
      <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPjxkZWZzPjxwYXR0ZXJuIGlkPSJncmlkIiB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHBhdHRlcm5Vbml0cz0idXNlclNwYWNlT25Vc2UiPjxwYXRoIGQ9Ik0gNDAgMCBMIDAgMCAwIDQwIiBmaWxsPSJub25lIiBzdHJva2U9IndoaXRlIiBzdHJva2Utb3BhY2l0eT0iMC4wNSIgc3Ryb2tlLXdpZHRoPSIxIi8+PC9wYXR0ZXJuPjwvZGVmcz48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSJ1cmwoI2dyaWQpIi8+PC9zdmc+')] opacity-30" />
      <div className="container mx-auto px-4 relative z-10 text-center">
        <div className="inline-block bg-white/10 backdrop-blur-sm rounded-2xl p-8 border border-white/20">
          <div className="text-white text-4xl md:text-5xl font-bold mb-2">
            Seu negócio
          </div>
          <div className="text-white text-4xl md:text-5xl font-bold">
            famoso
          </div>
        </div>
      </div>
    </section>
  );
};

export default StoreBanner;
