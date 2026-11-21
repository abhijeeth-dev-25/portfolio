import React, { useEffect, useRef, useState } from "react";
import { Command } from "cmdk";
import {
  ArrowUpDown, ArrowRight, Box, CircuitBoard, Command as CommandIcon, CornerDownLeft,
  FileText, Layers3, Mail, Monitor, Search, UserRound,
} from "lucide-react";
import { projects } from "../dist/projects.mjs";

const sections = [
  { id:"work", name:"Selected work", keywords:["projects","case studies","archive"], icon:Layers3 },
  { id:"profile", name:"Developer profile", keywords:["about","skills","stack","bio"], icon:UserRound },
  { id:"notebook", name:"Engineering notebook", keywords:["process","notes","code"], icon:CircuitBoard },
  { id:"studio", name:"MenuDot walkthrough", keywords:["studio","demo","menu","order","kitchen","restaurant"], icon:Box },
  { id:"contact", name:"Contact and links", keywords:["email","github","linkedin"], icon:Mail },
];

function caseIsOpen(){
  return document.querySelector("#notes")?.open === true;
}

function navigateTo(id){
  const section = document.getElementById(id);
  if(!section)return;
  if(window.location.hash==="#"+id)section.scrollIntoView({block:"start"});
  else window.location.hash=id;
  if(!section.hasAttribute("tabindex")) section.setAttribute("tabindex","-1");
  section.focus({preventScroll:true});
}

function openProject(id){
  const link=document.createElement("a");
  link.href="?project="+encodeURIComponent(id)+"#work";
  link.dataset.projectLink="";
  document.body.append(link);
  link.click();
  link.remove();
}

function Item({ icon: Icon, name, detail, keywords, action }){
  return (
    <Command.Item value={name} keywords={keywords} onSelect={action} className="ferric-command-item">
      <Icon size={17} strokeWidth={1.65} aria-hidden="true" />
      <span>{name}</span>
      {detail && <small>{detail}</small>}
      <CornerDownLeft className="ferric-command-enter" size={15} strokeWidth={1.5} aria-hidden="true" />
    </Command.Item>
  );
}

export function Palette(){
  const [open,setOpen]=useState(false);
  const [query,setQuery]=useState("");
  const [settings,setSettings]=useState({theme:"light",motionOff:false,motionFixed:false});
  const trigger=useRef(null);
  const opener=useRef(null);
  const pending=useRef(null);
  const focusFrame=useRef(null);
  const isOpen=useRef(false);

  function changeOpen(next){
    if(next===isOpen.current)return;
    if(next){
      if(caseIsOpen())return;
      if(focusFrame.current!==null){
        cancelAnimationFrame(focusFrame.current);
        focusFrame.current=null;
      }
      opener.current=document.activeElement;
      const motionToggle=document.getElementById("motion-toggle");
      setSettings({
        theme:document.documentElement.dataset.theme,
        motionOff:motionToggle?.getAttribute("aria-pressed")==="true",
        motionFixed:motionToggle?.disabled===true,
      });
      setQuery("");
    }
    isOpen.current=next;
    setOpen(next);
  }

  useEffect(()=>{
    function shortcut(event){
      if(event.repeat || event.altKey || event.shiftKey || !(event.metaKey || event.ctrlKey) || event.key.toLowerCase()!=="k" || caseIsOpen())return;
      event.preventDefault();
      changeOpen(!isOpen.current);
    }
    document.addEventListener("keydown",shortcut);
    return ()=>document.removeEventListener("keydown",shortcut);
  },[]);

  useEffect(()=>{
    if(open || !opener.current)return;
    const previous=opener.current;
    const action=pending.current;
    opener.current=null;
    pending.current=null;
    // Run after the modal focus scope releases its focus trap.
    focusFrame.current=requestAnimationFrame(()=>{
      focusFrame.current=requestAnimationFrame(()=>{
        focusFrame.current=null;
        if(caseIsOpen())return;
        const focusTarget=previous===document.body ? trigger.current : previous;
        if(focusTarget?.isConnected)focusTarget.focus({preventScroll:true});
        action?.();
      });
    });
    return ()=>{
      if(focusFrame.current!==null)cancelAnimationFrame(focusFrame.current);
      focusFrame.current=null;
    };
  },[open]);

  function select(action){
    pending.current=action;
    changeOpen(false);
  }

  const platformShortcut=typeof navigator!=="undefined" && /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘ K" : "Ctrl K";

  return (
    <>
      <button type="button" ref={trigger} className="ferric-command-trigger" aria-label="Open command menu" aria-haspopup="dialog" aria-expanded={open} onClick={()=>changeOpen(true)}>
        <CommandIcon size={15} strokeWidth={1.7} aria-hidden="true" />
        <span>Commands</span>
        <kbd aria-hidden="true">{platformShortcut}</kbd>
      </button>
      <Command.Dialog
        open={open}
        onOpenChange={changeOpen}
        label="Portfolio commands"
        overlayClassName="ferric-command-overlay"
        contentClassName={settings.motionOff ? "ferric-command-dialog ferric-command-still" : "ferric-command-dialog"}
        loop
      >
        <div className="ferric-command-field">
          <Search size={19} strokeWidth={1.6} aria-hidden="true" />
          <Command.Input value={query} onValueChange={setQuery} placeholder="Find a project, section, or setting" aria-label="Search portfolio commands" />
          <button type="button" className="ferric-command-close" onClick={()=>changeOpen(false)} aria-label="Close command menu">Esc</button>
        </div>
        <Command.List className="ferric-command-list">
          <Command.Empty className="ferric-command-empty">No matching commands.</Command.Empty>
          <Command.Group heading="Jump to">
            {sections.map(section=>(
              <Item key={section.id} icon={section.icon} name={section.name} keywords={section.keywords} action={()=>select(()=>navigateTo(section.id))} />
            ))}
          </Command.Group>
          <Command.Group heading="Projects">
            {projects.map(project=>(
              <Item key={project.id} icon={ArrowRight} name={project.name} detail={project.domain} keywords={[project.stack,project.domain,...project.families]} action={()=>select(()=>openProject(project.id))} />
            ))}
          </Command.Group>
          <Command.Group heading="Documents and settings">
            <Item icon={FileText} name="Open résumé" keywords={["resume","cv","print","pdf"]} action={()=>select(()=>window.location.assign("resume.html"))} />
            <Item icon={Monitor} name={settings.theme==="dark" ? "Switch to light mode" : "Switch to dark mode"} keywords={["theme","appearance","light","dark"]} action={()=>select(()=>document.getElementById("theme-toggle")?.click())} />
            {!settings.motionFixed && <Item icon={Box} name={settings.motionOff ? "Resume motion" : "Pause motion"} keywords={["animation","accessibility","reduced motion"]} action={()=>select(()=>document.getElementById("motion-toggle")?.click())} />}
          </Command.Group>
        </Command.List>
        <div className="ferric-command-footer">
          <span><ArrowUpDown size={13} aria-hidden="true" /> Navigate</span>
          <span><CornerDownLeft size={13} aria-hidden="true" /> Select</span>
          <span>Esc Close</span>
        </div>
      </Command.Dialog>
    </>
  );
}
