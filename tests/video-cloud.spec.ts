import { expect, test } from "vitest";
import { resolveConnection } from "../video/connection.js";
import { readProgress } from "../video/progress.js";

const target = { transport:"ssh-linux", sshHost:"h3-vm", python:"/opt/comfy/.venv/bin/python",
  worker:{studioDir:"/opt/comfy",port:8188} };

test("Linux runs the remote worker over noninteractive SSH without cmd.exe", () => {
  const out = resolveConnection(target);
  expect(out.cmd).toBe("ssh");
  expect(out.argv).toContain("BatchMode=yes");
  expect(out.argv.slice(-2)).toEqual(["h3-vm", "/opt/comfy/.venv/bin/python -X utf8 -"]);
  for (const patch of [{sshHost:"-option"}, {python:"/bin/python; echo"}, {worker:{studioDir:"relative"}},
    {worker:{studioDir:"/app",port:99999}}]) expect(()=>resolveConnection({...target,...patch})).toThrow();
});

test("node progress belongs only to the correct job and never invents a total", () => {
  const graph = {"7":{class_type:"SamplerCustomAdvanced"}, "8":{class_type:"SaveVideo"}};
  const data = {node:"7",prompt_id:"job",value:3,max:8};
  expect(readProgress("other",graph,{type:"progress",data})).toBeUndefined();
  expect(readProgress("job",graph,{type:"progress",data})).toEqual({stage:"采样",value:3,max:8});
  expect(readProgress("job",graph,{type:"executing",data:{...data,node:"8"}})).toEqual({stage:"保存成片"});
  expect(readProgress("job",graph,{type:"progress",data:{...data,max:0}})).toEqual({stage:"采样"});
});
