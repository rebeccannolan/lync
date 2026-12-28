import Image from 'next/image'

export function AppHeader({ title, intro }: { title: string; intro: string }) {
  return (
    <header className="rounded-b-[2rem] bg-lync px-5 pt-[calc(1.25rem+env(safe-area-inset-top))] pb-7 text-white">
      <div className="mx-auto max-w-5xl">
        <Image
          src="/brand/LOGO_WHITETEXT_NOBG.png"
          alt="Lync"
          width={640}
          height={200}
          sizes="120px"
          priority
          className="mb-4 -ml-2 h-7 w-auto object-contain"
        />
        <h1 className="font-display text-4xl leading-none font-semibold uppercase md:text-5xl">{title}</h1>
        <p className="mt-2 max-w-md text-[15px] text-white/90">{intro}</p>
      </div>
    </header>
  )
}
