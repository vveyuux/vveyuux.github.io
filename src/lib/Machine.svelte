<script lang="ts">
  import { onMount, tick } from 'svelte';
  import type { App } from './Desktop.svelte';
  import { play } from './sound.svelte';
  import { Spring, clamp, glassMatrix, mix, project, smooth, tube } from './camera';
  import type { Pose } from './workstation';
  import { startRenderer } from './renderer';

  import Duck from './Duck.svelte';
  import Peripherals from './Peripherals.svelte';
  import Monitor from './Monitor.svelte';
  import { moveDisk, type Disk } from './drive';

  let {
    active = $bindable(false),
    mounted = $bindable(null),
    missing = false,
  }: { active?: boolean; mounted?: Disk | null; missing?: boolean } = $props();
  let stage: HTMLDivElement;
  let canvas: HTMLCanvasElement;
  let glass: HTMLDivElement;
  let screen: HTMLDivElement;
  let trigger: HTMLButtonElement;
  let toy: Duck;
  let perched = $state(true);
  let peripherals = $state<Peripherals>();
  let monitor = $state<Monitor>();
  let sleeping = $state(false);
  let reading = $state(false);
  let drive: HTMLButtonElement;
  let sourceInDrive: HTMLElement | undefined;
  let idleTimer: ReturnType<typeof setTimeout>;
  let readTimer: ReturnType<typeof setTimeout>;
  let wall: HTMLButtonElement;
  let line: SVGPathElement;
  let shadow: HTMLDivElement;
  let cover: HTMLDivElement;
  let poster: HTMLImageElement;
  let tip: HTMLSpanElement;
  let powered = $state(true);
  let unplugged = $state(false);
  let dragging = $state(false);
  let app = $state<App>('About');
  let leaving = $state(false);
  let squawk = $state(false);
  let ready = $state(false);
  let cable: SVGSVGElement;

  let reduced = false;
  let machine: ReturnType<typeof startRenderer> = null;
  let progress = 0,
    previous = 0,
    frame = 0,
    entrance = 1;
  let width = 0,
    height = 0,
    cx = 0,
    cy = 0,
    unit = 0,
    socketX = 0,
    socketY = 0;
  let sw = 0,
    sh = 0;
  let drag: { id: number; x: number; y: number; rotate: boolean } | null = null;
  let didDrag = false;
  let powerButton: HTMLButtonElement;
  let plug: HTMLButtonElement;
  let cord: { id: number; x: number; y: number } | null = null;
  let movedCord = false;
  let slot = { x: 0, y: 0 };
  let flying: ReturnType<typeof moveDisk> | undefined;
  let spinZone = $state(false);
  let nearSocket = $state(false);
  let pulling = $state(false);
  let lastFocus: HTMLElement | null = null;
  let quackTimer: ReturnType<typeof setTimeout>;
  const cordX = new Spring(270, 28),
    cordY = new Spring(270, 28),
    swing = new Spring(105, 12),
    angle = new Spring(430, 35);
  const yaw = new Spring(),
    pitch = new Spring(),
    lift = new Spring(),
    bounce = new Spring(320, 12);
  const tx = new Spring(240, 22),
    ty = new Spring(240, 22),
    slack = new Spring(180, 13);
  const springs = [yaw, pitch, lift, bounce, tx, ty, slack, cordX, cordY, swing, angle];

  const translate = (x: number, y: number) => 'translate(' + x + 'px,' + y + 'px)';
  function request() {
    if (!frame) {
      previous = performance.now();
      frame = requestAnimationFrame(draw);
    }
  }

  function measure() {
    const r = stage.getBoundingClientRect(),
      socket = wall.getBoundingClientRect();
    width = innerWidth;
    height = innerHeight;
    unit = r.width;
    cx = r.left + unit * 0.5;
    cy = r.top + unit * 0.94;
    socketX = socket.left + socket.width / 2;
    socketY = socket.top + socket.height / 2;
    if (unplugged && !pulling) {
      cordX.reset(clamp(cordX.value, 26 - socketX, width - 26 - socketX));
      cordY.reset(clamp(cordY.value, 32 - socketY, height - 32 - socketY));
    }
    const narrow = width < 720 || width / height < 1.15;
    sw = Math.round(Math.min(width * (narrow ? 0.918 : 0.706), height * 1.46) / 2) * 2;
    sh = Math.round(Math.min(height * (narrow ? 0.815 : 0.72), sw * 1.92) / 2) * 2;
    glass.style.width = sw + 'px';
    glass.style.height = sh + 'px';
    glass.style.setProperty('--stretch', String((sh * tube.width) / (sw * tube.height)));
    request();
  }

  function draw(now: number) {
    const dt = clamp((now - previous) / 1000, 0, 0.072);
    previous = now;
    if (reduced) {
      progress = Number(active);
      entrance = 1;
      for (const s of springs) s.reset(s.target);
    } else {
      progress = clamp(progress + (active ? dt / 0.99 : -dt / 0.84));
      entrance = clamp(entrance + dt / 1.18);
      for (const s of springs) s.tick(dt);
    }

    if (leaving && !progress) leaving = false;
    ready = true;
    const rest = 1 - smooth(progress / 0.85);
    const align = smooth((progress - 0.22) / 0.53);
    const zoom = smooth((progress - 0.13) / 0.82);
    const intro = 1 - smooth((entrance - 0.12) / 0.88);
    const homeX = cx + tx.value;
    const homeY = cy + ty.value - lift.value * unit;
    const locate = smooth(progress / 0.68);
    const size = unit * (1 - 0.08 * intro + 0.08 * lift.value);
    const sx = size * Math.pow(sw / (tube.width * size), zoom);
    const sy = size * Math.pow(sh / (tube.height * size), zoom);
    const p: Pose = {
      x: mix(homeX + intro * unit * 0.055, width * 0.5, locate),
      y: mix(homeY - 0.1 * unit * intro, height * 0.5, locate) + sy * tube.y * zoom,
      sx,
      sy,
      yaw: (-0.33 + yaw.value) * (1 - align) * (1 - intro),
      pitch: (0.18 + pitch.value) * (1 - align) * (1 - intro),
      bounce: bounce.value,
      on: powered,
      perched,
    };

    const scale = ' scale(' + sx / 200 + ',' + sy / 200 + ')';
    const pose = machine?.render({
      yaw: p.yaw,
      pitch: p.pitch,
      bounce: p.bounce,
      on: p.on,
      perched,
      closeUp: progress >= 0.75,
    });
    if (pose && !(progress >= 0.75 && (pose.yaw || pose.pitch))) {
      if (!poster.hidden && !drag && !reduced) {
        yaw.value = 0.33;
        pitch.value = -0.18;
      }
      poster.hidden = true;
      canvas.hidden = false;
      canvas.style.transform = translate(p.x - sx * 0.75, p.y - sy * 1.25) + scale;
      p.yaw = pose.yaw;
      p.pitch = pose.pitch;
    } else {
      p.yaw = p.pitch = 0;
      poster.hidden = false;
      canvas.hidden = true;
      poster.style.transform = translate(p.x - sx * 0.53, p.y - sy * 0.96) + scale;
    }
    glass.style.transform = glassMatrix(p, sw, sh);
    glass.style.opacity = String(smooth((Math.cos(p.yaw) - 0.18) / 0.3));
    cover.style.opacity = String(smooth((progress - 0.39) / 0.36));
    const under = project(p, 0, -0.653, 0);
    shadow.style.transform =
      translate(under.x - unit * 0.66, under.y - unit * 0.105 + lift.value * unit) +
      ' scale(' +
      unit / 150 +
      ')';
    shadow.style.opacity = String((1 - intro) * rest * (1 - lift.value * 3));

    const hitSize = size * 1.16;
    trigger.style.transform = translate(p.x - hitSize * 0.5, p.y - size * 0.62);
    trigger.style.width = hitSize + 'px';
    trigger.style.height = size * 1.32 + 'px';
    const bird = project(p, -0.224, 0.778, 0.11);
    toy.place(bird.x, bird.y, size, canvas.hidden || !pose?.perched);
    const port = project(p, 0, -0.515, 0);
    peripherals?.connect(port.x, port.y);
    tip.style.transform = translate(homeX, homeY - unit * 1.02) + ' translate(-50%,-100%)';
    slot = project(p, 0.179, -0.337, 0.44);
    const slotWidth = size * 0.39 * Math.max(0.15, Math.cos(p.yaw));
    drive.style.width = slotWidth + 'px';
    drive.style.transform =
      translate(slot.x - slotWidth / 2, slot.y - 19) +
      ' rotate(' +
      Math.atan2(-Math.sin(p.pitch) * Math.sin(p.yaw), Math.cos(p.yaw)) +
      'rad)';
    drive.hidden = !mounted || !!flying || Math.cos(p.yaw) < 0.35 || active || leaving;
    const button = project(p, -0.357, -0.339, 0.461);
    const hit = clamp(size * 0.15, 36, 58);
    powerButton.style.transform = translate(button.x - hit / 2, button.y - hit / 2);
    powerButton.style.width = powerButton.style.height = hit + 'px';
    powerButton.hidden = missing || Math.cos(p.yaw) < 0.35 || active || leaving;
    const wire = project(p, 0.08, -0.29, -0.1);
    const x = socketX + cordX.value;
    const y = socketY + cordY.value;
    const sag = clamp(unit * 0.51 - Math.hypot(wire.x - x, wire.y - y) * 0.074, 24, 150) + slack.value;
    const turn = unplugged ? angle.value : 0;
    const ax = -Math.sin(turn),
      ay = Math.cos(turn);
    const endX = x + ax * 19,
      endY = y + ay * 19;
    const length = clamp(Math.hypot(wire.x - x, wire.y - y) * 0.42, 40, unit * 0.83);
    const tail = unplugged ? length : Math.max(0, wire.y - endY) + sag;
    const path = [
      'M',
      wire.x,
      wire.y,
      'C',
      mix(wire.x, x, 0.56) + swing.value,
      wire.y + sag,
      endX + ax * tail,
      endY + ay * tail,
      endX,
      endY,
    ].join(' ');
    line.setAttribute('d', path);
    const cableOpacity = String(smooth((entrance - 0.27) / 0.31) * (1 - smooth(progress / 0.37)));
    cable.style.opacity = plug.style.opacity = wall.style.opacity = cableOpacity;
    plug.style.transform = translate(x - 26, y - 26) + ' rotate(' + turn + 'rad)';
    frame =
      progress !== Number(active) || entrance < 1 || springs.some((s) => s.moving)
        ? requestAnimationFrame(draw)
        : 0;
  }

  function start(e: PointerEvent) {
    if (active || leaving || cord || flying || e.button !== 0 || drag) return;
    const rect = trigger.getBoundingClientRect();
    const rx = (e.clientX - rect.left) / rect.width,
      ry = (e.clientY - rect.top) / rect.height;
    didDrag = false;
    drag = {
      id: e.pointerId,
      x: e.clientX - tx.value,
      y: e.clientY - ty.value,
      rotate: poster.hidden && (ry > 0.66 || rx > 0.8 || rx < 0.11),
    };
    trigger.setPointerCapture(e.pointerId);
  }

  function follow(e: PointerEvent) {
    if (active || !unit || cord || leaving || flying) return;
    if (drag) {
      if (e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x,
        dy = e.clientY - drag.y;
      if (!didDrag && Math.hypot(dx - tx.value, dy - ty.value) < 5) return;
      if (!didDrag) play('grab', pan(e.clientX));
      didDrag = dragging = true;

      lift.target = 0.06;
      if (drag.rotate) {
        yaw.target = (dx / unit) * 4.7;
        play('turn', pan(cx));
        pitch.target = clamp((-dy / unit) * 0.65, -0.3, 0.61);
      } else {
        tx.reset(clamp(dx, unit * 0.52 - cx, width - cx - unit * 0.52));
        ty.reset(clamp(dy, unit * 0.96 - cy, height - cy - unit * 0.72));
        yaw.target = clamp(dx / unit, -0.44, 0.5);
        pitch.target = clamp((-dy / unit) * 0.25, -0.14, 0.28);
        if (!missing && powered && Math.hypot(cx + dx - socketX, cy + dy - socketY) > unit * 1.95) {
          disconnect();
          cordY.target = clamp(unit * 0.55, 45 - socketY, height - 36 - socketY);
        }
      }
    } else {
      if (e.pointerType !== 'mouse' || reduced) return;
      const dx = (e.clientX - cx - tx.value) / unit,
        dy = (e.clientY - cy - ty.value) / unit;
      spinZone = dy > 0.25 || dx > 0.35 || dx < -0.46;
      return;
    }
    request();
  }

  function end(e: PointerEvent) {
    if (!drag || drag.id !== e.pointerId) return;
    if (didDrag && !drag.rotate) play('drop', pan(cx));
    if (drag.rotate) {
      const turn = 2 * Math.PI;
      yaw.value %= turn;
      if (yaw.value > Math.PI) yaw.value -= turn;
      if (yaw.value < -Math.PI) yaw.value += turn;
      yaw.velocity = clamp(yaw.velocity, -5, 5);
    }
    returnHome();
    drag = null;
    dragging = false;
    request();
  }

  function returnHome() {
    for (const s of [tx, ty, yaw, pitch, lift]) s.target = 0;
    slack.velocity = didDrag ? 145 : 0;
  }

  const pan = (x: number) => (x / width) * 2 - 1;
  const distance = (x: number, y: number) => Math.hypot(x - socketX, y - socketY);
  const reach = () => clamp(unit * 0.245, 39, 64);

  function aimCord(x: number, y: number) {
    const next = distance(x, y) < reach();
    if (next && !nearSocket) play('snap', pan(socketX));
    nearSocket = next;
    swing.velocity = clamp(swing.velocity + (cordX.value + socketX - x) * 6, -900, 900);
    slack.velocity = clamp(slack.velocity + (cordY.value + socketY - y) * 4, -600, 600);
    cordX.reset(clamp(x, 24, width - 24) - socketX);
    cordY.reset(clamp(y, 32, height - 32) - socketY);
    request();
  }

  function pullCord(e: PointerEvent) {
    if (active || leaving || drag || cord || flying || e.button !== 0) return;
    const button = e.currentTarget as Element;
    e.preventDefault();
    button.setPointerCapture(e.pointerId);
    cord = { id: e.pointerId, x: e.clientX, y: e.clientY };
    movedCord = false;
    play('grab', pan(e.clientX));
  }

  function moveCord(e: PointerEvent) {
    if (!cord || cord.id !== e.pointerId) return;
    if (!movedCord && Math.hypot(e.clientX - cord.x, e.clientY - cord.y) < 6) return;
    const dx = e.clientX - cord.x,
      dy = e.clientY - cord.y;
    if (Math.hypot(dx, dy) > 3) {
      const target = distance(e.clientX, e.clientY) < reach() ? 0 : Math.atan2(dx, -dy);
      angle.target += Math.atan2(Math.sin(target - angle.target), Math.cos(target - angle.target));
      cord.x = e.clientX;
      cord.y = e.clientY;
    }
    movedCord = true;
    if (!unplugged) disconnect(e.clientX, e.clientY);
    pulling = true;
    aimCord(e.clientX, e.clientY);
  }

  function releaseCord(e: PointerEvent) {
    if (!cord || cord.id !== e.pointerId) return;
    cord = null;
    pulling = false;
    if (movedCord) {
      if (nearSocket) reconnect();
      else {
        slack.velocity = 240;
        cordY.target = clamp(cordY.value + 6, 32 - socketY, height - 32 - socketY);
        play('drop', pan(socketX + cordX.value));
      }
    }
    nearSocket = false;
    request();
  }

  function disconnect(x = socketX, y = socketY) {
    unplugged = true;
    powered = false;
    stopScreen();
    cordX.reset(x - socketX);
    cordY.reset(y - socketY);
    slack.velocity = 260;
    play('unplug', pan(socketX));
    request();
  }

  function clickPlug(e: MouseEvent) {
    if (e.detail && movedCord && e.currentTarget === plug) {
      movedCord = false;
      return;
    }
    if (unplugged) {
      reconnect();
      return;
    }
    disconnect();
    cordX.target = clamp(-unit * 0.12, 24 - socketX, width - 24 - socketX);
    cordY.target = clamp(Math.max(82, unit * 0.55), 32 - socketY, height - 32 - socketY);
  }

  function reconnect() {
    if (!unplugged) return;
    unplugged = false;
    angle.reset();
    cordX.target = cordY.target = 0;
    powered = true;
    loadScreen();
    slack.velocity = 240;
    returnHome();
    play('plug', pan(socketX));
    request();
  }

  function power() {
    if (unplugged) {
      reconnect();
      return;
    }
    powered = !powered;
    if (powered) loadScreen();
    else stopScreen();
    play(powered ? 'on' : 'off', pan(cx));
    request();
  }
  function quack() {
    clearTimeout(quackTimer);
    squawk = true;
    bounce.velocity = 32;
    play('duck', pan(cx));
    quackTimer = setTimeout(() => (squawk = false), 1050);
    request();
  }

  function stopScreen() {
    clearTimeout(idleTimer);
    clearTimeout(readTimer);
    reading = sleeping = false;
    monitor?.hidePointer();
  }

  function wake() {
    clearTimeout(idleTimer);
    if (!powered || unplugged || active || missing) return;
    if (sleeping) play('wake', pan(cx));
    sleeping = false;
    if (!reading) idleTimer = setTimeout(() => (sleeping = true), 20_000);
  }

  function peripheralInput(dx?: number, dy = 0, click = false) {
    if (!powered || unplugged || active) return false;
    const awake = !sleeping;
    wake();
    if (dx !== undefined) monitor?.point(dx, dy, click);
    return awake && !!mounted && !reading;
  }

  function selectPreview() {
    if (mounted && powered && !reading && !sleeping && monitor?.overPreview()) open(mounted);
  }

  function loadScreen() {
    stopScreen();
    if (!powered) return;
    if (!mounted) {
      wake();
      return;
    }
    reading = true;
    play('read', pan(slot.x));
    readTimer = setTimeout(() => {
      reading = false;
      wake();
    }, 800);
  }

  async function transfer(source: HTMLElement, out: boolean) {
    if (reduced) return;
    const motion = moveDisk(source, slot, unit, out);
    flying = motion;
    source.style.opacity = '0';
    await motion.finished;
    source.style.opacity = '';
    motion.remove();
    flying = undefined;
  }

  async function eject() {
    if (flying || cord || drag || active || !sourceInDrive) return;
    const source = sourceInDrive;
    const restoreFocus = document.activeElement === drive;
    stopScreen();
    play('eject', pan(slot.x));
    drive.hidden = true;
    await transfer(source, true);
    mounted = null;
    sourceInDrive = undefined;
    if (restoreFocus) source.focus({ preventScroll: true });
    wake();
    request();
  }

  const loadDesktop = () => import('./Desktop.svelte');
  function prepareDesktop() {
    void loadDesktop().catch(() => {});
  }

  export async function insert(file: Disk, source: HTMLElement) {
    if (flying || cord || drag || active) return;
    const same = mounted === file;
    if (!same) prepareDesktop();
    if (mounted) await eject();
    if (same || !stage?.isConnected) return;
    wake();
    play('grab', pan(source.getBoundingClientRect().left));
    await transfer(source, false);
    if (!stage?.isConnected) return;
    sourceInDrive = source;
    mounted = file;
    play('disk', pan(slot.x));
    loadScreen();
    request();
  }

  export async function open(file: App = 'About') {
    if (!stage || active || cord || drag || flying) return;
    if (!powered) power();
    lastFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    measure();
    app = file;
    leaving = false;
    active = true;
    stopScreen();
    play('open');
    request();
    await tick();
    screen.focus({ preventScroll: true });
  }

  async function close() {
    if (!active) return;
    active = false;
    leaving = true;
    wake();
    play('close');
    returnHome();
    request();
    await tick();
    const target = lastFocus && lastFocus !== document.body ? lastFocus : trigger;
    target.focus({ preventScroll: true });
  }

  function keyboard(e: KeyboardEvent) {
    if (!active) {
      if (missing || e.metaKey || e.ctrlKey || e.altKey || e.repeat || e.defaultPrevented) return;
      if (e.key === 'Escape' && mounted) {
        eject();
        return;
      }
      if ((e.key === 'Enter' || e.key === ' ') && (e.target as Element).closest('button,a')) return;
      if (
        e.key.length === 1 ||
        ['Enter', 'Shift', 'Backspace', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowUp'].includes(e.key)
      )
        peripherals?.type(e.key);
      return;
    }
    if (e.key === 'Escape') {
      close();
      return;
    }
    if (e.key !== 'Tab') return;
    const list = screen.querySelectorAll<HTMLElement>('button:not(:disabled),a[href],[tabindex="0"]');
    const first = list[0],
      last = list[list.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === screen)) {
      e.preventDefault();
      last?.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first?.focus();
    }
  }

  onMount(() => {
    const pref = matchMedia('(prefers-reduced-motion: reduce)');
    const motion = () => {
      reduced = pref.matches;
      request();
    };
    motion();
    wake();
    pref.addEventListener('change', motion);
    let alive = true;
    entrance = pref.matches ? 1 : 0;
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    tick().then(() => {
      if (alive) measure();
    });
    previous = performance.now();
    try {
      machine = startRenderer(canvas, request);
    } catch {
      machine = null;
    }
    return () => {
      alive = false;
      flying?.remove();
      stopScreen();
      clearTimeout(quackTimer);

      pref.removeEventListener('change', motion);
      cancelAnimationFrame(frame);
      observer.disconnect();
      machine?.dispose();
    };
  });
</script>

<svelte:window
  onresize={measure}
  onscroll={() => {
    if (!active) measure();
  }}
  onpointermove={follow}
  onkeydown={keyboard}
/>

<div
  class={[
    'scene',
    {
      active,
      leaving,
      off: !powered,
      unplugged,
      dragging,
      ready,
      squawk,
      reading,
      sleeping,
      loaded: !!mounted,
      missing,
      nearSocket,
      pulling,
    },
  ]}
  bind:this={stage}
>
  {#if !ready}
    <img class="still" src="/assets/station.webp" width="212" height="332" fetchpriority="high" alt="" />
  {/if}
  <button
    class="socket"
    bind:this={wall}
    aria-label={unplugged ? 'Plug in computer' : 'Unplug computer'}
    onclick={clickPlug}
    inert={active}
    hidden={missing}
  >
    <span class="outlet"></span><span class="ring"></span>
  </button>
  {#if !missing}
    <span aria-hidden="true" class="hint">
      {unplugged
        ? 'Plug me in'
        : !powered
          ? 'Power on'
          : sleeping
            ? 'Wake me up'
            : reading
              ? 'Reading…'
              : mounted
                ? 'Open ' + mounted
                : 'Click the screen'}
      <svg viewBox="0 0 50 30"><path d="M46 2Q42 25 5 21M14 13L4 21L13 29" /></svg>
    </span>
  {/if}
  <div class="space">
    <div class="cover" bind:this={cover}></div>
    <svg class="cable" bind:this={cable} aria-hidden="true">
      <path id="lead" bind:this={line} /><use
        href="#lead"
        stroke="#f9eacc"
        opacity=".42"
        stroke-width="1.6"
        transform="translate(0,-1)"
      /><use
        href="#lead"
        class="cord-hit"
        role="presentation"
        onpointerdown={pullCord}
        onpointermove={moveCord}
        onpointerup={releaseCord}
        onpointercancel={releaseCord}
        onlostpointercapture={releaseCord}
      />
    </svg>
    <div class="shadow" bind:this={shadow}></div>
    <canvas bind:this={canvas} aria-hidden="true"></canvas>
    <img
      src="/assets/station.webp"
      alt=""
      width="212"
      height="332"
      fetchpriority="high"
      class="poster"
      bind:this={poster}
    />
    <div class="glass" bind:this={glass}>
      <div class="picture">
        {#if missing}
          <div class="error">404 <span>☹</span></div>
        {:else}
          <div class="portrait" aria-hidden="true">
            <div class="microbar">◆ &nbsp; File &nbsp; Edit &nbsp; Image &nbsp; Palette</div>
            <div class="photo"></div>
            <div class="palette">✥ ✎<br />◫ ✕<br />▧ ●<br />☞ ◆<br />✚ ☼</div>
            <div class="chips"></div>
          </div>
          <Monitor bind:this={monitor} {mounted} {reading} {sleeping} />
        {/if}
        <div
          class="system"
          role="dialog"
          aria-modal="true"
          aria-label="Veerayuth’s computer"
          tabindex="-1"
          bind:this={screen}
          inert={!active}
        >
          {#if active || leaving}
            {#await loadDesktop()}
              <div class="boot" role="status">Loading desktop…</div>
            {:then module}
              <module.default
                {app}
                {close}
                {active}
                shutdown={() => {
                  close();
                  power();
                }}
              />
            {:catch}
              <div class="boot">Couldn’t load the desktop.<button onclick={close}>Back to desk</button></div>
            {/await}
          {/if}
        </div>
      </div>
    </div>
    <button
      class="trigger"
      bind:this={trigger}
      aria-label={sleeping
        ? 'Wake computer'
        : powered && mounted
          ? reading
            ? 'Reading disk'
            : 'Open ' + mounted
          : powered
            ? 'Zoom into computer'
            : unplugged
              ? 'Reconnect computer'
              : 'Turn on computer'}
      aria-haspopup="dialog"
      inert={active}
      onpointerenter={prepareDesktop}
      onfocus={prepareDesktop}
      onpointerdown={start}
      onlostpointercapture={end}
      onpointercancel={end}
      onpointerup={end}
      onclick={(e) => {
        if (e.detail && didDrag) {
          didDrag = false;
          return;
        }
        if (!powered) power();
        else if (sleeping) wake();
        else if (!reading) open(missing ? 'Missing' : (mounted ?? 'About'));
      }}
    ></button>
    <button
      class="drive"
      bind:this={drive}
      aria-label="Eject disk"
      onclick={eject}
      data-disk={mounted}
      inert={active}
      hidden
    >
      <span></span>
    </button>
    <Duck bind:this={toy} bind:perched {active} {quack} invalidate={request} />
    <span class="sr-only" aria-live="polite">
      {!powered
        ? 'Power off'
        : sleeping
          ? 'Sleeping'
          : reading
            ? 'Reading disk'
            : mounted
              ? mounted + ' ready. Select the screen to open.'
              : ''}
    </span>
    <button
      class="switch"
      bind:this={powerButton}
      aria-label={powered
        ? 'Switch computer off'
        : unplugged
          ? 'Reconnect and switch on'
          : 'Switch computer on'}
      aria-pressed={powered}
      onclick={power}
      hidden={missing}
      inert={active}
    ></button>
    <button
      class="plug"
      bind:this={plug}
      aria-label={unplugged ? 'Reconnect power plug' : 'Pull out power plug'}
      onpointerdown={pullCord}
      onpointermove={moveCord}
      onpointerup={releaseCord}
      onpointercancel={releaseCord}
      onlostpointercapture={releaseCord}
      onclick={clickPlug}
      inert={active}
      hidden={missing}
    >
      <i></i><span></span>
    </button>
    <span class="tip" bind:this={tip}>
      {squawk
        ? 'Quack!'
        : unplugged
          ? 'Reconnect'
          : powered
            ? spinZone
              ? 'Drag to spin'
              : 'Drag to move'
            : 'Power on'}
    </span>
  </div>
</div>
{#if !missing}<Peripherals
    bind:this={peripherals}
    {active}
    input={peripheralInput}
    select={selectPreview}
  />{/if}

<style>
  .scene {
    --unit: clamp(126px, 17.5svh, 179px);
    width: var(--unit);
    aspect-ratio: 1/1.63;
    position: relative;
    flex: none;
    z-index: 3;
  }
  .scene:not(.missing) {
    --unit: min(21vw, 32svh, 430px);
    position: absolute;
    left: calc(69% - var(--unit) / 2);
    bottom: calc(var(--depth) - var(--unit) * 0.25);
  }
  .scene.active,
  .scene.leaving {
    z-index: 10;
  }
  .hint {
    position: absolute;
    pointer-events: none;
    top: 1%;
    left: 99%;
    width: max-content;
    color: #264c42;
    font:
      600 clamp(17px, 1.55vw, 24px)/1 Caveat,
      cursive;
    transform: rotate(-7deg);
    animation: fade-in 0.44s 0.9s backwards;
  }
  .hint svg {
    width: 2.65em;
    height: 1.6em;
    display: block;
    margin-top: 0.25em;
  }
  .scene:is(.active, .off, .dragging, .leaving, .pulling) .hint {
    display: none;
  }
  .off:not(.unplugged) .switch {
    box-shadow:
      0 0 0 2px #ffedb9b0,
      inset 0 0 10px #f3a656b5;
  }
  .scene.unplugged:not(.pulling, .dragging) .hint {
    display: block;
  }
  @media (pointer: coarse) {
    .scene:not(.off, .sleeping, .reading, .loaded) .hint {
      font-size: 0;
    }
    .scene:not(.off, .sleeping, .reading, .loaded) .hint::before {
      content: 'Tap the screen';
      font-size: 18px;
    }
    .scene:not(.off, .sleeping, .reading, .loaded) .hint svg {
      font-size: 16px;
    }
  }
  .space,
  .cover,
  .cable {
    position: fixed;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
  }
  .still {
    position: absolute;
    left: 50%;
    top: 0;
    visibility: visible;
    width: calc(1.06 * var(--unit));
    height: auto;
    transform-origin: center;
    transform: translate(-44.8%, -6.2%) scale(0.92);
  }
  canvas {
    position: absolute;
    top: 0;
    left: 0;
    width: 300px;
    height: 450px;
    transform-origin: 0 0;
  }
  .space {
    visibility: hidden;
  }
  .ready .space {
    visibility: visible;
  }
  .cover {
    background: radial-gradient(ellipse at 36% 0, #fff5e0, #ded5c3 90%);
    opacity: 0;
  }
  .active .cover {
    pointer-events: auto;
  }
  .cable {
    stroke-width: 5.5;
    stroke: #554f42;
    filter: drop-shadow(1px 2px 1px #4029114f);
  }
  .cord-hit {
    stroke: transparent;
    stroke-width: 25;
    pointer-events: stroke;
    touch-action: none;
    cursor: grab;
  }
  .cord-hit:active {
    cursor: grabbing;
  }
  .missing .cable,
  .missing .socket,
  .missing .plug,
  .missing .switch {
    display: none;
  }
  .scene:not(.ready) .socket {
    visibility: hidden;
  }
  :is(.active, .leaving) .cord-hit {
    pointer-events: none;
  }
  .switch,
  .plug {
    position: absolute;
    left: 0;
    top: 0;
    pointer-events: auto;
    transition: none;
    touch-action: none;
    -webkit-tap-highlight-color: transparent;
    border-radius: 50%;
  }
  .switch:hover {
    background: radial-gradient(#fff4 12%, #fc8b3922 29%, transparent 54%);
  }
  .switch:active {
    background: radial-gradient(#40200055 17%, transparent 42%);
  }
  .switch:focus-visible {
    outline-color: #ae4d18;
  }
  .plug {
    width: 52px;
    height: 52px;
    display: grid;
    place-items: center;
    cursor: grab;
    filter: drop-shadow(1px 3px 2px #28190566);
  }
  .plug:active {
    cursor: grabbing;
  }
  .plug span {
    width: 29px;
    height: 29px;
    border-radius: 50% 50% 43% 43%;
    background: linear-gradient(125deg, #8b8675, #514d41 60%, #36332d);
    border: 1px solid #474438;
    box-shadow:
      inset 1px 2px 1px #fff6,
      0 3px #37362e;
    transition: scale 0.18s var(--out);
    position: relative;
  }
  .plug span::after {
    content: '';
    position: absolute;
    left: 9px;
    bottom: -10px;
    width: 10px;
    height: 11px;
    border-radius: 2px;
    background: repeating-linear-gradient(#46443c 0 2px, #666251 2px 3px);
  }
  .plug span::before {
    content: '';
    position: absolute;
    inset: 6px;
    bottom: 50%;
    top: 34%;
    background: repeating-linear-gradient(#24251d 0 1px, transparent 1px 3px);
  }
  .unplugged .plug span {
    width: 34px;
    height: 32px;
    border-radius: 30% 30% 48% 48%/19% 19% 67% 67%;
    background: linear-gradient(102deg, #242820, #666757 8%, #53564e 19%, #2e342e 84%, #161919 95%);
    box-shadow:
      inset 0 2px 1px #f0ecc860,
      inset 0 -3px #1418117a,
      0 2px 2px #241a1170;
    border-color: #262822;
  }
  .unplugged .plug span::before {
    inset: 6px 5px 10px;
    background: repeating-linear-gradient(#191d1b 0 2px, #89908088 2px 3px, transparent 3px 5px);
    border-radius: 4px;
  }
  .unplugged .plug span::after {
    width: 12px;
    left: 10px;
    height: 15px;
    bottom: -11px;
    background:
      linear-gradient(90deg, #14110c77, #fff1 23%, #0005),
      repeating-linear-gradient(#2b2d27 0 3px, #53564a 3px 4px);
    clip-path: polygon(0 0, 100% 0, 84% 100%, 16% 100%);
  }
  .plug i {
    position: absolute;
    top: 0;
    left: 15px;
    width: 22px;
    height: 20px;
    transition:
      transform 0.2s,
      opacity 0.16s;
  }
  .plug i::before,
  .plug i::after {
    content: '';
    position: absolute;
    left: 0;
    top: 0;
    width: 6px;
    height: 100%;
    border-radius: 3px 3px 1px 1px;
    background: linear-gradient(90deg, #997036, #ebc684 16%, #fff5b5 38%, #dfa94e 65%, #8b652e);
    box-shadow:
      inset 0 1px 1px #fff9bd,
      0 0 0 0.5px #7b552c;
  }
  .plug i::after {
    left: auto;
    right: 0;
  }
  .scene:not(.unplugged) .plug i {
    opacity: 0;
    transform: translateY(8px);
  }
  .unplugged .plug i {
    transform: translateY(-6px);
  }
  .plug:hover span,
  .pulling .plug span {
    scale: 1.13;
  }
  .socket {
    position: absolute;
    left: calc(50% + min(21.25vw, 1.22 * var(--unit)));
    top: 48%;
    width: clamp(51px, 4.4vw, 85px);
    aspect-ratio: 0.8;
    display: grid;
    place-items: center;
    transform: translate(-50%, -50%);
    border-radius: 11%;
    background: linear-gradient(132deg, #fff6de, #d8cfb9);
    box-shadow:
      inset 1px 2px 2px #fff,
      0 2px #bdb59f,
      2px 4px 3px #22342555,
      6px 9px 15px #27372924;
    transition: box-shadow 0.16s;
  }
  .socket::before,
  .socket::after {
    content: '';
    position: absolute;
    top: 8%;
    width: 4px;
    height: 4px;
    background: #8d897b;
    border: 1px solid #faf4de;
    border-radius: 50%;
  }
  .socket::after {
    top: auto;
    bottom: 8%;
  }
  .socket:active {
    transform: translate(-50%, -50%);
  }
  .outlet {
    width: 71%;
    aspect-ratio: 1;
    border-radius: 50%;
    box-shadow:
      inset 1px 2px 4px #5747315c,
      0 2px 2px #fff9;
    background:
      radial-gradient(circle at 33% 49%, #43382b 7%, transparent 9%),
      radial-gradient(circle at 67% 49%, #43382b 7%, transparent 9%), #d0c6af;
  }
  .ring {
    position: absolute;
    inset: -9px;
    border: 2px dashed #fff8d4;
    border-radius: 17%;
    opacity: 0;
    transition: opacity 0.15s;
  }
  .unplugged .ring {
    opacity: 1;
    transition: opacity 0.64s ease 1.5s;
  }
  .drive {
    top: 0;
    left: 0;
    height: 38px;
    position: absolute;
    pointer-events: auto;
    transition: none;
    border-radius: 4px;
  }
  .drive span {
    display: block;
    margin: auto;
    height: clamp(3px, calc(var(--unit) * 0.019), 7px);
    width: 80%;
    background: linear-gradient(#0004, transparent 46%, #fff4 60%, #0002), #326c74;
    border-radius: 2px;
    box-shadow: 0 1.5px 1px #352312;
    transition: translate 0.18s;
  }
  .drive[data-disk='Arcade'] span {
    background-color: #dca635;
  }
  .drive[data-disk='Experience'] span {
    background-color: #c96039;
  }
  .drive:is(:hover, :focus-visible) span {
    translate: 0 2px;
  }
  .reading .drive::after {
    content: '';
    position: absolute;
    right: 6%;
    top: calc(50% + var(--unit) * 0.044);
    width: 12%;
    height: clamp(2px, calc(var(--unit) * 0.016), 6px);
    background: #ffcb63;
    box-shadow: 0 0 5px 2px #fc7923;
    animation: blink 0.19s steps(2) infinite alternate;
  }
  @keyframes blink {
    from {
      opacity: 0.25;
    }
  }
  .nearSocket .socket {
    box-shadow:
      0 0 0 8px #fff5ca77,
      0 0 32px 6px #fff7c2;
  }
  .poster,
  .glass,
  .trigger,
  .tip,
  .shadow {
    position: absolute;
    top: 0;
    left: 0;
    transform-origin: 0 0;
  }
  .shadow {
    width: 225px;
    height: 46px;
    background: radial-gradient(ellipse, #42352260, #5f55432b 46%, transparent 71%);
    filter: blur(4px);
  }
  .shadow::before,
  .shadow::after {
    content: '';
    position: absolute;
    inset: 22% 16% 39%;
    background: #42341d55;
    border-radius: 50%;
  }
  .shadow::after {
    inset: -68% -27% 53% 37%;
    background: #43311d18;
    transform: skewX(-52deg);
    border-radius: 12px;
    filter: blur(10px);
  }
  .trigger {
    pointer-events: auto;
    touch-action: none;
    cursor: grab;
    -webkit-tap-highlight-color: transparent;
    transition: none;
  }
  .trigger:active,
  .dragging .trigger {
    cursor: grabbing;
  }

  .tip {
    background: #34352f;
    color: #fffefa;
    border-radius: 8px;
    padding: 5px 11px;
    font:
      500 13px/1.45 DM,
      sans-serif;
    white-space: nowrap;
    opacity: 0;
    transition: opacity 0.16s;
  }
  .tip::before {
    content: '';
    position: absolute;
    left: calc(50% - 4px);
    bottom: -3px;
    width: 8px;
    height: 8px;
    transform: rotate(45deg);
    background: inherit;
  }
  .squawk .tip,
  .trigger:focus-visible ~ .tip {
    opacity: 1;
  }
  .active :is(.tip, .trigger),
  .leaving .tip {
    opacity: 0;
    pointer-events: none;
  }
  .glass {
    border-radius: 5.5% / 7.5%;
    background: radial-gradient(ellipse at 48% 40%, #333a37, #101518);
    overflow: hidden;
    isolation: isolate;
    container-type: size;
    box-shadow: 0 0 0 0.8px #16191b;
  }
  .glass::before,
  .glass::after {
    content: '';
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: 4;
    border-radius: inherit;
  }
  .glass::after {
    box-shadow:
      inset 0 0 2.1cqw #0d171960,
      inset 0 0 0.62cqw #0b131b55;
    background:
      radial-gradient(ellipse at 42% -18%, #fff5 0%, #fff1 22%, transparent 43%),
      linear-gradient(127deg, #fff3, transparent 23%, transparent 85%, #fff1);
  }
  .glass::before {
    background: repeating-linear-gradient(transparent 0 1.2%, #10272b14 1.2% 1.6%);
  }
  .active .glass::before,
  .leaving .glass::before {
    background: repeating-linear-gradient(transparent 0 2px, #182d3e09 2px 3px);
  }
  .picture,
  .portrait,
  .photo,
  .system {
    position: absolute;
    inset: 0;
  }
  .picture {
    background: #c1edef;
    animation: power-up 0.52s var(--out) both;
    transform-origin: center;
  }
  .off .picture {
    animation: power-down 0.38s both;
  }
  @keyframes power-up {
    0% {
      opacity: 0;
      transform: scale(0.04, 0.005);
      filter: brightness(3);
    }
    24% {
      opacity: 1;
      transform: scale(0.92, 0.008);
      filter: brightness(3);
    }
    61% {
      transform: scale(1, 0.97);
      filter: brightness(1.5);
    }
    100% {
      transform: scale(1);
      filter: none;
    }
  }
  @keyframes power-down {
    0% {
      transform: scale(1);
    }
    44% {
      transform: scale(0.99, 0.009);
      filter: brightness(3);
    }
    74% {
      transform: scale(0.73, 0.006);
      opacity: 1;
      filter: brightness(3);
    }
    100% {
      transform: scale(0.04, 0.004);
      opacity: 0;
    }
  }
  .portrait {
    color: #0d3138;
    background: #75afb4;
    font: bold 2.8cqw/1.1 monospace;
    transition:
      filter 0.23s,
      opacity 0.24s 0.21s;
  }
  .microbar {
    background: #d1ffff;
    border-bottom: 0.42cqw solid;
    padding: 1.4cqh 4cqw;
  }
  .photo {
    inset: 13% 6% 8% 16%;
    background: #427f84 url('/assets/portrait.webp') center top/100% 130% no-repeat;
    background-blend-mode: luminosity;
    border: 0.7cqw solid;
    box-shadow: 1cqw 1cqw #2c5054;
  }
  .photo::after {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(#46f8ff1c, #6fefff26);
  }
  .palette {
    position: absolute;
    top: 13%;
    left: 2%;
    line-height: 1.65;
    padding: 1.6cqw;
    background: #a8d8db;
    border: 0.55cqw solid;
  }
  .chips {
    position: absolute;
    bottom: 4%;
    left: 11%;
    width: 48%;
    height: 10%;
    background: repeating-linear-gradient(90deg, #273f4b 0 10%, #bce6ed 10% 20%);
    border: 1cqw solid #162932;
  }
  .boot {
    display: grid;
    height: 100%;
    place-content: center;
    gap: 1em;
    text-align: center;
    background: #c0dbce;
    color: #173732;
    font: 600 clamp(14px, 3cqw, 22px) monospace;
  }
  .boot button {
    text-decoration: underline;
  }
  .system {
    outline: 0;
    opacity: 0;
    transition: opacity 0.16s 0.3s;
  }
  .active .system {
    pointer-events: auto;
    opacity: 1;
    transition-delay: 0.42s;
  }
  .active .portrait {
    opacity: 0;
    filter: brightness(1.6);
  }
  .active .error {
    opacity: 0;
  }
  .error {
    transition: opacity 0.28s 0.22s;
    display: grid;
    place-content: center;
    text-align: center;
    background: #f8f9f7;
    height: 100%;
    font: 900 30cqw/0.92 monospace;
  }
  .error span {
    font-size: 16cqw;
  }
  @media (hover: hover) and (pointer: fine) {
    .scene:not(.dragging, .active, .leaving) .trigger:hover ~ .tip {
      opacity: 1;
      transition-delay: 0.35s;
    }
  }
  @keyframes fade-in {
    from {
      opacity: 0;
    }
  }
  @media (max-width: 700px) {
    .scene {
      --unit: clamp(105px, 15.8svh, 139px);
    }
    .glass {
      border-radius: 6.5% / 4%;
    }
  }
  @media (max-width: 780px) and (min-height: 576px), (max-aspect-ratio: 1/1), (max-width: 629px) {
    .scene:not(.missing) {
      --unit: min(44vw, max(103px, calc((100svh - 300px) * 0.3)), 22svh);
      bottom: calc(var(--depth) - var(--unit) * 0.16);
      left: calc(40% - var(--unit) / 2);
    }
    .socket {
      left: calc(50% + min(42vw, 1.18 * var(--unit)));
      top: 53%;
    }
    .hint {
      top: -3%;
      left: 88%;
    }
    .cable {
      stroke-width: 4;
    }
  }
  @media (max-height: 575px) and (min-width: 630px) {
    .hint {
      top: -12%;
      font-size: 16px;
    }
    .socket {
      left: 170%;
    }
  }
  @media (max-height: 620px) {
    .scene {
      --unit: 104px;
    }
  }
  @media (prefers-reduced-motion: reduce), (scripting: none) {
    .still {
      position: absolute;
      transform: translate(-50%, -1.2%);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .off .picture {
      opacity: 0;
    }
  }
</style>
