<svg
  class="lake"
  viewBox="0 0 160 124"
  preserveAspectRatio="none"
  shape-rendering="crispEdges"
  aria-hidden="true"
>
  <defs>
    <linearGradient id="sunrise" x2="0" y2="1">
      <stop stop-color="var(--sky)" />
      <stop offset=".6" stop-color="var(--haze)" />
    </linearGradient>
    <linearGradient id="water" x2="0" y2="1">
      <stop stop-color="var(--haze)" /><stop offset=".24" stop-color="var(--lake)" /><stop
        offset="1"
        stop-color="#193e51"
      />
    </linearGradient>
    <path
      id="fir"
      d="M6 0h2v4h2v4h2v2H9v2h3v3h2v2H9v2h3v2h2v2h2v2H8v5H6v-5h-8v-2h2v-3h2v-2h3v-1H0v-2h2v-3h3v-2H2V8h2V4h2z"
    />
  </defs>
  <path fill="url(#sunrise)" d="M0 0h160v124H0z" />
  <g class="stars" fill="#fffacf">
    {#each Array(28) as _, i}
      <rect x={(i * 67) % 158} y={(i * 37) % 52} width={i % 3 ? 1 : 2} height="1" />
    {/each}
  </g>
  <path
    class="sun"
    fill="#fff8bd"
    d="M106 12h12v2h5v3h3v5h2v11h-2v5h-3v3h-5v2h-12v-2h-5v-3h-3v-5h-2V22h2v-5h3v-3h5z"
  />
  <path
    class="moon"
    fill="#fffae0"
    d="M106 12h6v3h-4v4h-2v9h2v4h4v3h5v2h6v-2h4v3h-3v3h-5v2h-13v-2h-5v-3h-3v-5h-2V22h2v-5h3v-3h5z"
  />
  <g class="clouds" fill="#fffaea" opacity=".75">
    <path
      d="M-20 31h15v-4h8v-5h18v3h5v4h13v3h16v2h-75zM53 17h9v-3h7v-4h13v3h6v3h6v3H53zM104 37h10v-3h21v-3h9v-5h21v10h12v3h-73z"
    />
  </g>
  <path
    fill="#867d93"
    d="M0 49h16v-6h10v-5h6v-5h7v4h5v4h7v6h8v6h7v3h9v-3h8v-5h7v-4h6v-4h6v5h7v4h10v4h7v-6h7v-6h9v-5h9v3h9v44H0z"
  />
  <path
    fill="#ffe8cf"
    d="M19 43h7v-5h6v-5h7v4h5v4h7v6h-6v-3h-5v-3h-4v4h-4v3h-4v-6h-4v3h-5zM86 48h4v-4h6v-4h6v5h7v4h-5v-2h-5v3h-4v-4h-5v5h-4z"
  />
  <path
    fill="#405775"
    d="M0 40h6v6h9v4h10v4h8v5h10v4h8v-4h7v-5h7v-5h6v-4h7v6h6v4h8v4h8v4h17v-4h12v-7h8v-6h9v-5h14v35H0z"
  />
  <path fill="url(#water)" d="M0 69h160v56H0z" />
  <path
    fill="#18404c"
    d="M0 55h12v3h14v5h12v4h12v4h10v3H36v4H0zm160-1h-19v6h-10v4h-6v3h-12v3h-8v3h24v3h31z"
  />
  <g fill="#214353">
    {#each Array(13) as _, i}
      <use
        href="#fir"
        transform={'translate(' +
          (i < 7 ? i * 6 : 159 - (i - 7) * 6) +
          ' ' +
          (43 + ((i * 7) % 11)) +
          ') scale(.68 .86)'}
      />
    {/each}
  </g>
  <g class="ripples" fill="#ffddb2">
    <path
      d="M86 72h20v2H86zM91 76h21v2H91zM107 80h13v1h-13zM92 85h20v2H92zM96 91h13v2H96zM85 98h35v2H85zM111 105h9v1h-9zM96 113h16v2H96z"
    />
  </g>
  <g fill="#bbf3f4" opacity=".52">
    <path
      d="M19 84h25v1H19zM83 79h-6v1h6zM10 90h21v2H10zM133 89h13v2h-13zM110 94h19v1h-19zM52 113h33v1H52z"
    />
  </g>
  <g class="swimmer">
    <ellipse cx="61" cy="103" rx="29" ry="3" fill="#173542" />
    <path fill="#f7aa29" d="M40 87h7v4h14v-6h-3V73h4v-4h12v4h4v12h-4v3h-5v3h5v6h-5v4H48v-4h-5v-5h-3z" />
    <path fill="#ffdf52" d="M40 84h6v4h16v-6h-3V72h4v-3h10v3h4v11h-5v3h-5v4h5v6H46v-5h-6z" />
    <path fill="#ef8236" d="M73 78h10v5H73z" /><path fill="#382f2e" d="M69 73h3v5h-3z" />
    <path fill="#fff5b4" d="M48 90h12v4H48zM64 70h7v2h-7z" />
    <path fill="#acdee1" d="M34 101h18v2H34zM70 99h10v2H70z" />
  </g>
  <g fill="#102c39">
    <use href="#fir" transform="translate(-7,58) scale(2.4)" /><use
      href="#fir"
      transform="translate(14,83) scale(1.6)"
    /><use href="#fir" transform="translate(138,73) scale(2.1)" />
    <path d="M0 111h21v4h12v4h11v5H0zm160-5h-9v4h-11v5h-9v4h-17v5h46z" />
  </g>
</svg>

<style>
  .lake {
    display: block;
    width: 100%;
    height: 100%;
    stroke: none;
  }
  stop {
    transition: stop-color var(--light-change);
  }
  .sun {
    opacity: calc(1 - var(--rim));
    transition: opacity var(--light-change);
  }
  .stars,
  .moon {
    opacity: var(--rim);
    transition: opacity var(--light-change);
  }
  .swimmer {
    animation: float 3.4s steps(10) infinite alternate;
  }
  .ripples {
    animation: sparkle 2.8s steps(5) infinite alternate;
  }
  .clouds {
    opacity: calc(0.75 - var(--rim) * 0.52);
    transition: opacity var(--light-change);
    animation: wind 26s steps(20) infinite alternate;
  }
  @keyframes wind {
    to {
      transform: translateX(18px);
    }
  }
  @keyframes float {
    from {
      transform: translate(0, -1px);
    }
    50% {
      transform: translate(6px, 2px);
    }
    to {
      transform: translate(13px, 0);
    }
  }
  @keyframes sparkle {
    from {
      opacity: 0.36;
    }
    to {
      transform: translateX(-5px);
      opacity: 0.85;
    }
  }
</style>
