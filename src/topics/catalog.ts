// Existing numeric paths are bookmarks. Keep the route independent of display order and artwork.
export const catalog = [
 ['city','Calling the City',0,0,0,'Foundation','Cities','See how shade changes temperatures on two city streets.'],
 ['wool','A New Use for Old',0,1,1,'Intermediate','Materials','Follow a wool cooperative from stage cushions to classroom insulation.'],
 ['night','Night Migration',0,2,2,'Advanced','Nature','Follow researchers tracking birds over Spain after dark.'],
 ['course','Course Booking',2,0,3,'Foundation','Conversation','Book a pottery class, visit a studio and investigate ancient ceramics.'],
 ['museum','Museum Tour',2,1,4,'Intermediate','Tour','Explore vintage trams, visitor research and the conservation lab.'],
 ['field','Field Work',2,2,5,'Advanced','Research','Join a butterfly count and test how easily observers miss a sighting.'],
 ['roofs','The Future of Urban Farming',0,3,36,'Advanced','Cities','Track a crate of salad leaves from a rooftop farm to a restaurant kitchen.'],
 ['halls','University Accommodation',2,3,37,'Intermediate','Campus','Reserve a room, tour Orchard Hall and explore the acoustics of shared buildings.'],
] as const;
export function topicIndex(skill:number,route:number){return catalog.findIndex(row=>row[2]===skill&&row[3]===route)}
export function resolveTopic(path:string){const match=/^practice\/(reading|listening)\/(0|[1-9]\d*)$/.exec(path);return match?topicIndex(match[1]==='reading'?0:2,Number(match[2])):-1}
