/* Modified in the slopesleep fork. Scoped to the H3 workspace and inline players. */
export const css = `
.h3page{--line:color-mix(in srgb,currentColor 13%,transparent);--accent:var(--studio-accent,#5367df);--tint:color-mix(in srgb,currentColor 3%,transparent);height:100%;overflow:auto;container-type:inline-size;font:inherit;font-size:14px;line-height:1.55;color:inherit}
.h3page *,.h3page{box-sizing:border-box}
.h3wrap{max-width:1460px;margin:auto;padding:0 24px 24px}
.h3head,.h3foot,.h3row,.h3device,.h3page button,.h3pick{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.h3head,.h3foot,.h3row{justify-content:space-between}
.h3head{padding:13px 0;margin-bottom:18px;border-bottom:1px solid var(--line)}
.h3head h1{font-size:16px;letter-spacing:-.025em;margin:0}
.h3page h2{font-size:14px;font-weight:600;margin:0}
.h3page small,.h3meta,.h3foot{font-size:12px;opacity:.75}
.h3device{max-width:100%;overflow-wrap:anywhere;font-size:13px}
.h3dot{width:7px;height:7px;background:#969ca7;border-radius:50%}
.h3dot[data-state=online]{background:#16ad81}.h3dot[data-state=error]{background:#e56b5b}
.h3grid{display:grid;grid-template-columns:minmax(0,1fr) clamp(330px,36cqw,470px);gap:22px;align-items:start}
.h3form,.h3monitor,.h3form details[open],.h3form label{display:grid;min-width:0;gap:14px}
.h3monitor{grid-template-columns:minmax(0,1fr);grid-column:1;grid-row:1;position:sticky;top:14px}
.h3form{grid-column:2;grid-row:1;border-radius:16px;background:var(--tint);border:1px solid var(--line);padding:18px}
.h3form label{gap:6px;font-size:13px;font-weight:500}
.h3page input,.h3page select,.h3page textarea,.h3page button,.h3pick{color:inherit;background:var(--dsw-alias-bg-base,transparent);border-radius:10px;border:1px solid var(--line);font:inherit;padding:9px 11px}
.h3page input,.h3page select,.h3page textarea{width:100%;min-width:0;font-size:14px}
.h3page option{color:CanvasText;background:Canvas}
.h3page textarea{resize:vertical;min-height:132px;line-height:1.65}
.h3page :focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.h3page button,.h3pick,.h3page summary,.h3foot a{cursor:pointer}
.h3page button{justify-content:center;font-size:13px;padding:6px 12px}
.h3page button:hover:not(:disabled),.h3pick:hover{border-color:var(--accent)}
.h3page button:disabled{opacity:.48;cursor:default}
.h3form .h3pick{position:relative;border-style:dashed;padding:14px;place-items:center;gap:3px}
.h3pick input{position:absolute;inset:0;height:100%;cursor:pointer;opacity:0}
.h3pick:focus-within{outline:2px solid var(--accent)}
.h3fields{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);gap:12px}
.h3advanced{border-block:1px solid var(--line);padding-block:12px;font-size:13px}
.h3advanced>*+*{margin-top:10px}
.h3page .h3go{background:var(--accent);border:none;padding:12px;color:white;font-size:14px;font-weight:600}
.h3page .h3go:hover:not(:disabled){filter:brightness(1.08)}
.h3screen,.h3frame{display:grid;place-items:center;position:relative;overflow:hidden;aspect-ratio:16/9;border-radius:16px}
.h3screen>div{display:grid;justify-items:center;gap:12px;text-align:center;padding:16px}
.h3screen svg{color:var(--accent)}
.h3frame{background:#101219}
.h3frame video{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
.h3player .h3playbtn{position:absolute;font-size:23px;cursor:pointer;background:#101a;padding:12px 19px;border-radius:99px;color:white;border:1px solid #fff9}
.h3foot{margin-top:10px}.h3foot a{color:inherit;text-underline-offset:3px}
.h3msg,.h3progress,.h3notice{padding:12px 14px;border-radius:12px;background:var(--tint);overflow-wrap:anywhere}
.h3msg[role=alert]{background:color-mix(in srgb,#f45 10%,transparent);border-left:3px solid #e56b5b}
.h3progress{grid-row:2;display:grid;gap:8px;font-variant-numeric:tabular-nums}
.h3progress progress{width:100%;accent-color:var(--accent);height:9px}
.h3page .h3notice{font-size:12px;background:color-mix(in srgb,#eeac36 12%,transparent)}
.h3inline,.h3tool{display:grid;gap:6px;max-width:560px;margin:8px 0}.h3inline video,.h3tool video{max-width:100%;max-height:320px;border-radius:8px;background:#161818}.h3inline button{justify-self:start;cursor:pointer}
@container(max-width:780px){.h3wrap{padding:0 14px 16px}.h3grid{display:flex;flex-direction:column;gap:16px;align-items:stretch}.h3monitor{position:static}.h3form{padding:13px}.h3screen{max-height:230px;width:100%}.h3head{margin-bottom:12px}}
@container(max-width:390px){.h3fields{grid-template-columns:1fr}}
`;
