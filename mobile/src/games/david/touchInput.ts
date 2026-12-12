/** A finger owns exactly one control, even if a native event contains other fingers. */
export type TouchPoint = {identifier:number;pageX:number;pageY:number};
export type TouchControl = 'joystick'|'jump'|'fire';
export class TouchInput {
  private owners = new Map<number,TouchControl>();
  private origin = {x:0,y:0};
  private travel = 1;
  offset = {x:0,y:0};
  axis = 0;
  begin(kind:TouchControl,point:TouchPoint,center?:{x:number;y:number;travel:number}) {
    if(this.owners.has(point.identifier))return false;
    if(kind==='joystick'){
      if(this.held('joystick')||!center)return false;
      this.origin=center;this.travel=center.travel;
    }
    this.owners.set(point.identifier,kind);
    this.move(point);
    return true;
  }
  held(kind:TouchControl){return Array.from(this.owners.values()).includes(kind);}
  private move(point:TouchPoint){
    if(this.owners.get(point.identifier)!=='joystick')return;
    const dx=point.pageX-this.origin.x,dy=point.pageY-this.origin.y;
    const factor=Math.min(1,this.travel/(Math.hypot(dx,dy)||1));
    this.offset={x:dx*factor,y:dy*factor};
    const normalized=this.offset.x/this.travel;
    this.axis=Math.abs(normalized)<.22?0:Math.sign(normalized)*Math.min(1,(Math.abs(normalized)-.22)/.78);
  }
  /** Native touches is the complete active set, not just the changed contacts. */
  reconcile(active:readonly TouchPoint[],ended:readonly TouchPoint[]=[]){
    const endedIds=new Set(ended.map(t=>t.identifier));
    const remaining=new Map(active.filter(t=>!endedIds.has(t.identifier)).map(t=>[t.identifier,t]));
    for(const id of this.owners.keys()){
      const point=remaining.get(id);
      if(!point)this.owners.delete(id);
      else this.move(point);
    }
    if(!this.held('joystick')){this.axis=0;this.offset={x:0,y:0};}
  }
  clear(){this.owners.clear();this.axis=0;this.offset={x:0,y:0};}
}
