import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useSelector } from "react-redux";
import { connectSocket, disconnectSocket } from "../lib/socketClient";

const SocketConnection = ({ children }) => {
  const { user } = useSelector((s) => s.auth);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!user) {
      disconnectSocket();
      return;
    }

    const socket = connectSocket();
    if (!socket) return;

    const handleNotification = (notification) => {
      queryClient.setQueryData(["notifications"], (old) => {
        if (!old) return old;
        return {
          notifications: [notification, ...old.notifications],
          unreadCount: old.unreadCount + 1,
        };
      });
    };

    socket.on("notification", handleNotification);

    return () => {
      socket.off("notification", handleNotification);
    };
  }, [user, queryClient]);

  return children;
};

export default SocketConnection;
