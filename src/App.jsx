import { useEffect, useState } from "react";

const demoCamera = "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1400&q=85";
const go2rtcPlayer = "http://192.168.1.16:1984/stream.html?src=camara";
const demoPhotos = [
  "https://images.unsplash.com/photo-1500534623283-312aade485b7?auto=format&fit=crop&w=1800&q=88",
  "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=1800&q=88",
  "https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1800&q=88",
];
const complementaryColor = (hex) => `#${(0xffffff - Number.parseInt(hex.slice(1), 16)).toString(16).padStart(6, "0")}`;
const modeFromPath = () => ({ "/reloj": "reloj", "/widget": "widgets", "/foto": "fotos" })[window.location.pathname.replace(/\/$/, "")] || null;

function App() {
  const forcedMode = modeFromPath();
  const [cameraUrl, setCameraUrl] = useState(() => localStorage.getItem("sentinel-camera") || demoCamera);
  const [inputUrl, setInputUrl] = useState(cameraUrl);
  const [cameraName, setCameraName] = useState("Rack principal");
  const [isLive, setIsLive] = useState(true);
  const [date, setDate] = useState(new Date());
  const [imageError, setImageError] = useState(false);
  const [screen, setScreen] = useState("standby");
  const [mode, setMode] = useState(forcedMode || "reloj");
  const [accent, setAccent] = useState("#1688ff");
  const [showSeconds, setShowSeconds] = useState(true);
  const [use24Hour, setUse24Hour] = useState(true);
  const [timeZone, setTimeZone] = useState("America/Bogota");
  const [dateFormat, setDateFormat] = useState("long");
  const [photoProvider, setPhotoProvider] = useState("immich");
  const [photoUrl, setPhotoUrl] = useState("");
  const [immichUrl, setImmichUrl] = useState("");
  const [immichApiKey, setImmichApiKey] = useState("");
  const [immichAlbumId, setImmichAlbumId] = useState("");
  const [googleAlbumId, setGoogleAlbumId] = useState("");
  const [photoIndex, setPhotoIndex] = useState(0);
  const [photoDuration, setPhotoDuration] = useState(10);
  const [photoOpacity, setPhotoOpacity] = useState(0.82);
  const [photoTransition, setPhotoTransition] = useState("fade");
  const [photoEffect, setPhotoEffect] = useState("natural");
  const [overlayOpacity, setOverlayOpacity] = useState(1);
  const [city, setCity] = useState(() => localStorage.getItem("sentinel-city") || "Bogotá");
  const [cityInput, setCityInput] = useState(city);
  const [weather, setWeather] = useState({ temperature: 29, humidity: null, wind: null, label: "" });
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const complement = complementaryColor(accent);

  useEffect(() => {
    const timer = window.setInterval(() => setDate(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    fetch("/api/settings")
      .then((response) => response.ok ? response.json() : Promise.reject(new Error("settings unavailable")))
      .then((settings) => {
        if (settings.cameraUrl) {
          setCameraUrl(settings.cameraUrl);
          setInputUrl(settings.cameraUrl);
        }
        if (!forcedMode && settings.mode) setMode(settings.mode);
        if (settings.accent) setAccent(settings.accent);
        if (typeof settings.showSeconds === "boolean") setShowSeconds(settings.showSeconds);
        if (typeof settings.use24Hour === "boolean") setUse24Hour(settings.use24Hour);
        if (settings.timeZone) setTimeZone(settings.timeZone);
        if (settings.city) {
          setCity(settings.city);
          setCityInput(settings.city);
        }
        if (settings.dateFormat) setDateFormat(settings.dateFormat);
        if (settings.photoProvider) setPhotoProvider(settings.photoProvider);
        if (typeof settings.photoUrl === "string") setPhotoUrl(settings.photoUrl);
        if (typeof settings.immichUrl === "string") setImmichUrl(settings.immichUrl);
        if (typeof settings.immichApiKey === "string") setImmichApiKey(settings.immichApiKey);
        if (typeof settings.immichAlbumId === "string") setImmichAlbumId(settings.immichAlbumId);
        if (typeof settings.googleAlbumId === "string") setGoogleAlbumId(settings.googleAlbumId);
        if (Number.isFinite(settings.photoDuration)) setPhotoDuration(settings.photoDuration);
        if (Number.isFinite(settings.photoOpacity)) setPhotoOpacity(settings.photoOpacity);
        if (settings.photoTransition) setPhotoTransition(settings.photoTransition);
        if (settings.photoEffect) setPhotoEffect(settings.photoEffect);
        if (Number.isFinite(settings.overlayOpacity)) setOverlayOpacity(settings.overlayOpacity);
      })
      .catch(() => {})
      .finally(() => setSettingsLoaded(true));
  }, []);

  useEffect(() => {
    if (!settingsLoaded) return undefined;
    const timer = window.setTimeout(() => {
      fetch("/api/settings", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ cameraUrl, mode, accent, showSeconds, use24Hour, timeZone, city, dateFormat, photoProvider, photoUrl, immichUrl, immichApiKey, immichAlbumId, googleAlbumId, photoDuration, photoOpacity, photoTransition, photoEffect, overlayOpacity }),
      }).catch(() => {});
    }, 250);
    return () => window.clearTimeout(timer);
  }, [settingsLoaded, cameraUrl, mode, accent, showSeconds, use24Hour, timeZone, city, dateFormat, photoProvider, photoUrl, immichUrl, immichApiKey, immichAlbumId, googleAlbumId, photoDuration, photoOpacity, photoTransition, photoEffect, overlayOpacity]);

  useEffect(() => {
    if (mode !== "fotos") return undefined;
    const timer = window.setInterval(() => setPhotoIndex((index) => (index + 1) % demoPhotos.length), photoDuration * 1000);
    return () => window.clearInterval(timer);
  }, [mode, photoDuration]);

  useEffect(() => {
    const controller = new AbortController();
    const loadWeather = async () => {
      try {
        const geoResponse = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=es&format=json`, { signal: controller.signal });
        const place = (await geoResponse.json()).results?.[0];
        if (!place) return;
        const weatherResponse = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m&timezone=auto`, { signal: controller.signal });
        const current = (await weatherResponse.json()).current;
        setWeather({ temperature: Math.round(current.temperature_2m), humidity: current.relative_humidity_2m, wind: Math.round(current.wind_speed_10m), label: place.name });
      } catch (error) {
        if (error.name !== "AbortError") console.warn("No se pudo actualizar el clima", error);
      }
    };
    loadWeather();
    return () => controller.abort();
  }, [city]);

  const saveCamera = () => {
    const next = inputUrl.trim() || demoCamera;
    setCameraUrl(next);
    setImageError(false);
    localStorage.setItem("sentinel-camera", next);
  };

  const saveCity = (event) => {
    event.preventDefault();
    const nextCity = cityInput.trim();
    if (!nextCity) return;
    setCity(nextCity);
    localStorage.setItem("sentinel-city", nextCity);
  };

  const timeParts = new Intl.DateTimeFormat("es-CO", { timeZone, hour: "numeric", minute: "2-digit", second: "2-digit", hour12: !use24Hour }).formatToParts(date);
  const getPart = (type) => timeParts.find((part) => part.type === type)?.value || "";
  const period = getPart("dayPeriod");
  const hours = getPart("hour").padStart(2, "0");
  const minutes = getPart("minute").padStart(2, "0");
  const formatTime = `${hours}:${minutes}${use24Hour ? "" : ` ${period}`}`;
  const seconds = getPart("second").padStart(2, "0");
  const dateOptions = dateFormat === "numeric"
    ? { day: "2-digit", month: "2-digit", year: "numeric" }
    : dateFormat === "short"
      ? { weekday: "short", day: "numeric", month: "short" }
      : { weekday: "long", day: "numeric", month: "long" };
  const formatDate = new Intl.DateTimeFormat("es-CO", { ...dateOptions, timeZone }).format(date);
  const renderDigits = (value, prefix) => value.split("").map((digit, index) => <span key={`${prefix}-${index}`}>{digit}</span>);

  const fullscreen = () => {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
    else document.exitFullscreen?.();
  };

  if (screen === "settings") {
    return (
      <main className="settings-screen" style={{ "--accent": accent, "--complement": complement }}>
        <header className="settings-header"><button className="back-button" onClick={() => setScreen("standby")}>‹</button><span>configuración</span><span className="settings-counter">standby</span></header>
        <section className="settings-content">
          <p className="eyebrow">personaliza tu pantalla</p>
          <h1>Modo StandBy</h1>
          <p className="settings-intro">Elige qué quieres ver cuando tu servidor esté en reposo.</p>
          <section className="settings-group"><h2>modo de pantalla</h2><nav className="mode-grid">
            <button className={mode === "reloj" ? "selected" : ""} onClick={() => { setMode("reloj"); setScreen("standby"); }}><strong>16:56</strong><span>reloj</span></button>
            <button className={mode === "widgets" ? "selected" : ""} onClick={() => { setMode("widgets"); setScreen("standby"); }}><strong>◷ ◫</strong><span>widgets</span></button>
            <button className={mode === "fotos" ? "selected" : ""} onClick={() => { setMode("fotos"); setScreen("standby"); }}><strong>▧</strong><span>fotos / cámara</span></button>
          </nav></section>
          <section className="settings-group"><h2>apariencia</h2><div className="settings-row"><span><b>color de acento</b><small>aplicado al reloj y controles</small></span><span className="color-options">{["#1688ff", "#d9ef55", "#ff5f57", "#bf8cff"].map((color) => <button key={color} aria-label={`Color ${color}`} className={accent === color ? "color selected" : "color"} style={{ background: color }} onClick={() => setAccent(color)} />)}</span></div><div className="settings-row"><span><b>formato de 24 horas</b><small>{use24Hour ? "militar · 21:45" : "12 horas · 09:45 PM"}</small></span><button className={`toggle ${use24Hour ? "on" : ""}`} onClick={() => setUse24Hour((value) => !value)} aria-label="Cambiar formato de hora"><i /></button></div><div className="settings-row"><span><b>mostrar segundos</b><small>mantiene el tiempo vivo</small></span><button className={`toggle ${showSeconds ? "on" : ""}`} onClick={() => setShowSeconds((value) => !value)} aria-label="Mostrar segundos"><i /></button></div></section>
          <section className="settings-group"><h2>hora y fecha</h2><div className="photo-options"><label><span>zona horaria</span><select value={timeZone} onChange={(event) => setTimeZone(event.target.value)} aria-label="Zona horaria"><option value="America/Bogota">Bogotá · Colombia</option><option value="America/Mexico_City">Ciudad de México</option><option value="America/New_York">Nueva York</option><option value="America/Los_Angeles">Los Ángeles</option><option value="America/Sao_Paulo">São Paulo</option><option value="Europe/Madrid">Madrid</option><option value="UTC">UTC</option></select></label><label><span>formato de fecha</span><select value={dateFormat} onChange={(event) => setDateFormat(event.target.value)} aria-label="Formato de fecha"><option value="long">viernes, 14 de agosto</option><option value="short">vie., 14 ago.</option><option value="numeric">14/08/2026</option></select></label></div><small className="settings-note">La hora se calcula usando la zona seleccionada.</small></section>
          <section className="settings-group"><h2>ubicación y clima</h2><form className="settings-camera" onSubmit={saveCity}><input value={cityInput} onChange={(event) => setCityInput(event.target.value)} placeholder="Ciudad, país" aria-label="Ciudad" /><button type="submit">actualizar</button></form><small className="settings-note">{weather.label || city}: {weather.temperature}°C{weather.humidity !== null ? ` · humedad ${weather.humidity}%` : ""}{weather.wind !== null ? ` · viento ${weather.wind} km/h` : ""}.</small></section>
          <section className="settings-group"><h2>fuente de cámara</h2><form className="settings-camera" onSubmit={(event) => { event.preventDefault(); saveCamera(); }}><input value={inputUrl} onChange={(event) => setInputUrl(event.target.value)} placeholder="http://192.168.1.100/mjpeg" aria-label="URL de cámara IP" /><button type="submit">guardar</button></form><small className="settings-note">Para RTSP necesitarás un puente como go2rtc o MediaMTX.</small></section>
          <section className="settings-group"><h2>fuente de fotos</h2><label className="settings-field"><span>proveedor</span><select value={photoProvider} onChange={(event) => setPhotoProvider(event.target.value)} aria-label="Proveedor de fotos"><option value="immich">Immich</option><option value="google">Google Fotos</option></select></label>{photoProvider === "immich" ? <><label className="settings-field"><span>servidor Immich</span><input value={immichUrl} onChange={(event) => setImmichUrl(event.target.value)} placeholder="http://192.168.1.20:2283" /></label><label className="settings-field"><span>API key</span><input type="password" value={immichApiKey} onChange={(event) => setImmichApiKey(event.target.value)} placeholder="clave de Immich" /></label><label className="settings-field"><span>ID del álbum</span><input value={immichAlbumId} onChange={(event) => setImmichAlbumId(event.target.value)} placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" /></label></> : <label className="settings-field"><span>ID del álbum de Google Fotos</span><input value={googleAlbumId} onChange={(event) => setGoogleAlbumId(event.target.value)} placeholder="álbum autorizado" /></label>}<small className="settings-note">Las credenciales se guardan en la configuración del servidor. Google Fotos requiere autorización OAuth.</small></section>
          <section className="settings-group"><h2>transiciones y efectos</h2><div className="photo-options"><label><span>transición</span><select value={photoTransition} onChange={(event) => setPhotoTransition(event.target.value)} aria-label="Transición de fotos"><option value="fade">fundido suave</option><option value="slide">deslizamiento</option><option value="zoom">zoom lento</option></select></label><label><span>efecto</span><select value={photoEffect} onChange={(event) => setPhotoEffect(event.target.value)} aria-label="Efecto de fotos"><option value="natural">natural</option><option value="mono">blanco y negro</option><option value="sepia">sepia</option><option value="cinema">cinematográfico</option></select></label></div><small className="settings-note">Se aplican cada vez que cambia la foto.</small></section>
          <section className="settings-group"><h2>duración de fotos</h2><label className="range-row"><span><b>tiempo por imagen</b><small>{photoDuration} segundos</small></span><input type="range" min="3" max="120" step="1" value={photoDuration} onChange={(event) => setPhotoDuration(Number(event.target.value))} aria-label="Tiempo de cada imagen" /></label></section>
          <section className="settings-group"><h2>opacidad</h2><label className="range-row"><span><b>fondo fotográfico</b><small>{Math.round(photoOpacity * 100)}%</small></span><input type="range" min="0.2" max="1" step="0.01" value={photoOpacity} onChange={(event) => setPhotoOpacity(Number(event.target.value))} /></label><label className="range-row"><span><b>reloj y datos</b><small>{Math.round(overlayOpacity * 100)}%</small></span><input type="range" min="0.35" max="1" step="0.01" value={overlayOpacity} onChange={(event) => setOverlayOpacity(Number(event.target.value))} /></label></section>
        </section>
      </main>
    );
  }

  return (
    <main className={`shell standby-${mode}`} style={{ "--accent": accent, "--complement": complement, "--overlay-opacity": overlayOpacity }}>
      <button className="icon-button fullscreen-button" onClick={fullscreen} aria-label="Pantalla completa">⛶</button>
      <button className="settings-button" onClick={() => setScreen("settings")} aria-label="Abrir configuración">configurar</button>

      <section className="dashboard">
        <section className="clock-panel panel">
          <figure className="clock-wrap" aria-label="Reloj digital">
            <strong className="digital-clock">{renderDigits(hours, "hours")}<i>:</i>{renderDigits(minutes, "minutes")}{showSeconds && <><i>:</i>{renderDigits(seconds, "seconds")}</>}{!use24Hour && <small className="period">{period}</small>}</strong>
            <span className="clock-side-info"><b>{formatDate.replace(" de ", ", ").replace(" de ", " ")}</b><b>{weather.temperature}°C</b></span>
          </figure>
          <div className="date-line">modo {mode} · actualizado cada segundo</div>
          <footer className="clock-footer"><span>sincronizado con el sistema</span><span className="tiny-dot" /></footer>
        </section>

        {mode !== "reloj" && <section className={`camera-panel panel ${mode === "fotos" ? `photo-mode photo-transition-${photoTransition} photo-effect-${photoEffect}` : ""}`}>
          <header className="panel-heading">
            <button className={`live-pill ${isLive ? "active" : ""}`} onClick={() => setIsLive((value) => !value)}><span className="live-dot" />{isLive ? "en vivo" : "pausada"}</button>
          </header>
          <figure className="camera-frame">
            {mode === "widgets" ? <iframe src={go2rtcPlayer} title="Cámara IP en vivo" allow="autoplay; fullscreen" /> : <img key={`${photoIndex}-${photoUrl}`} style={{ opacity: photoOpacity, "--photo-opacity": photoOpacity }} src={photoUrl || demoPhotos[photoIndex]} onError={() => setImageError(true)} alt={`Foto ${photoIndex + 1}`} />}
            {mode !== "widgets" && <div className="camera-overlay"><span>{photoProvider}</span><span>{formatTime}:{seconds}</span></div>}
            {!isLive && <div className="paused-state">transmisión pausada</div>}
          </figure>
        </section>}
      </section>

      <footer className="footer"><span>proxmox homelab</span><span>última comprobación hace 12 s</span><span>v1.0.0</span></footer>
    </main>
  );
}

export { App };
