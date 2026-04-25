const Message = require('./models/Message');

module.exports = (io) => {
  io.on('connection', (socket) => {
    console.log(`[Socket] A user connected: ${socket.id}`);

    // Join a specific chat room
    socket.on('join_chat', (chatId) => {
      socket.join(chatId);
      console.log(`[Socket] User ${socket.id} joined room: ${chatId}`);
    });

    // Handle incoming messages
    socket.on('send_message', async (data) => {
      // data should contain { chatId, senderId, senderName, text, time }
      console.log(`[Socket] Message sent to ${data.chatId}: ${data.text}`);
      
      try {
        // Save the message to MongoDB
        const newMessage = new Message({
          chatId: data.chatId,
          senderId: data.senderId,
          senderName: data.senderName,
          text: data.text,
          time: data.time
        });
        await newMessage.save();

        // Broadcast the message to everyone in the room EXCEPT the sender
        socket.to(data.chatId).emit('receive_message', data);
      } catch (error) {
        console.error('[Socket] Error saving message to database:', error);
      }
    });

    // WebRTC Signaling
    socket.on('call_user', (data) => {
      // Forward the incoming call signal to the specific room
      console.log(`[Socket] Call initiated in room ${data.room}`);
      socket.to(data.room).emit('call_user', { signal: data.signalData, from: socket.id });
    });

    socket.on('answer_call', (data) => {
      // Forward the answer signal back to the room
      console.log(`[Socket] Call answered in room ${data.room}`);
      socket.to(data.room).emit('call_accepted', data.signal);
    });

    socket.on('end_call', (data) => {
      console.log(`[Socket] Call ended in room ${data.room}`);
      socket.to(data.room).emit('end_call');
    });

    socket.on('disconnect', () => {
      console.log(`[Socket] User disconnected: ${socket.id}`);
    });
  });
};
