# Final Submission Notes

**Live deployment:** https://eyouth-30904190400248-event-pulse.vercel.app

**Tech stack:** Node.js, Express, MongoDB (Atlas), JWT auth, Socket.io, Jest/Supertest, deployed on Vercel.

**Note on Socket.io:** Real-time announcement push works locally and on persistent hosts, but Vercel serverless functions cannot hold WebSocket connections open. Announcement history remains fully available live via `GET /api/announcements/:eventId`. 
