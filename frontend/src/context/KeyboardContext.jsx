import { createContext, useContext, useEffect, useCallback } from "react";
import { useDispatch } from "react-redux";
import { playNext, playPrevious, setPlayStatus } from "../store/playerSlice";
import { PlayerContext } from "./PlayerContext";

export const KeyboardContext = createContext();

const KeyboardContextProvider = ({ children }) => {
  const dispatch = useDispatch();
  const { play, pause, playStatus, audioRef } = useContext(PlayerContext);

  const handleKeyDown = useCallback(
    (e) => {
      // Prevent scrolling the page with Space
      if (e.code === "Space" && e.target === document.body) {
        e.preventDefault();
        if (playStatus) {
          pause();
        } else {
          play();
        }
      }

      // Arrow Right: next track
      if (e.code === "ArrowRight" && e.target === document.body) {
        dispatch(playNext());
        setTimeout(() => audioRef.current?.play(), 50);
      }

      // Arrow Left: previous track
      if (e.code === "ArrowLeft" && e.target === document.body) {
        dispatch(playPrevious());
        setTimeout(() => audioRef.current?.play(), 50);
      }
    },
    [playStatus, play, pause, dispatch, audioRef]
  );

  useEffect(() => {
    // Add the listener to the window
    window.addEventListener("keydown", handleKeyDown);

    // CRITICAL: Remove the listener when component unmounts or deps change
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [handleKeyDown]); // Re-register when handleKeyDown changes

  return (
    <KeyboardContext.Provider value={{}}>
      {children}
    </KeyboardContext.Provider>
  );
};

export default KeyboardContextProvider;