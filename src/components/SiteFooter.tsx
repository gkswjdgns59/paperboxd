export default function SiteFooter() {
  return (
    <footer className="mx-auto w-full max-w-5xl px-5 pb-10 pt-16 text-xs leading-relaxed text-muted">
      <p className="border-t border-line pt-5">
        Programme data © ACM CHI, licensed under{" "}
        <a
          className="underline decoration-line underline-offset-2 hover:text-fg"
          href="https://creativecommons.org/licenses/by-nc-sa/4.0/"
          target="_blank"
          rel="noreferrer"
        >
          CC BY-NC-SA 4.0
        </a>
        . Other metadata from{" "}
        <a className="underline decoration-line underline-offset-2 hover:text-fg" href="https://openalex.org" target="_blank" rel="noreferrer">
          OpenAlex
        </a>
        . A non-commercial prototype for the CHI 2027 Digital Experience Competition.
      </p>
    </footer>
  );
}
