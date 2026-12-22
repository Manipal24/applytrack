self.addEventListener('push',e=>{
 let data=e.data?.json()||{}
 e.waitUntil(self.registration.showNotification(data.title||'ApplyTrack',{body:data.body||'Review new matches',tag:'applytrack-'+data.time,data:{id:data.id}}))
})
self.addEventListener('notificationclick',e=>{
 e.notification.close()
 let url=new URL('radar.html#new',self.registration.scope)
 e.waitUntil(clients.openWindow(url.href))
})
