import arrow_left from "./left_arrow.png";
import arrow_right from "./right_arrow.png";
import clock_icon from "./clock_icon.png";
import home_icon from "./home.png";
import img1 from "./img1.jpg";
import img10 from "./img10.jpg";
import img11 from "./img11.jpg";
import img14 from "./img14.jpg";
import img15 from "./img15.jpg";
import img16 from "./img16.jpg";
import img2 from "./img2.jpg";
import img3 from "./img3.jpg";
import img4 from "./img4.jpg";
import img5 from "./img5.jpg";
import img7 from "./img7.jpg";
import img8 from "./img8.jpg";
import img9 from "./img9.jpg";
import like_icon from "./like.png";
import logo_icon from "./logo.png";
import loop_icon from "./loop.png";
import mic_icon from "./mic.png";
import mute_icon from "./mute.png";
import next_icon from "./next.png";
import pause_icon from "./pause.png";
import play_icon from "./play.png";
import plays_icon from "./plays.png";
import plus_icon from "./plus.png";
import prev_icon from "./prev.png";
import queue_icon from "./queue.png";
import search_icon from "./search.png";
import shuffle_icon from "./shuffle.png";
import song1 from "./song1.mp3";
import song2 from "./song2.mp3";
import song3 from "./song3.mp3";
import song4 from "./song4.mp3";
import song5 from "./song5.mp3";
import song6 from "./song6.mp3";
import song7 from "./song7.mp3";
import song8 from "./song8.mp3";
import speaker_icon from "./speaker.png";
import spotify_logo from "./spotify_logo.png";
import stack_icon from "./stack.png";
import volume_icon from "./volume.png";
import zoom_icon from "./zoom.png";

export const assets = {
  logo_icon,
  mute_icon,
  home_icon,
  like_icon,
  loop_icon,
  mic_icon,
  next_icon,
  play_icon,
  plays_icon,
  prev_icon,
  search_icon,
  shuffle_icon,
  speaker_icon,
  stack_icon,
  zoom_icon,
  plus_icon,
  volume_icon,
  queue_icon,
  pause_icon,
  arrow_left,
  arrow_right,
  spotify_logo,
  clock_icon,
};

export const albumsData = [
  { id: 0, name: "Top 50 Global",     image: img8,  desc: "Your weekly update of the most played tracks", bgColor: "#2a4365" },
  { id: 1, name: "Top 50 India",      image: img9,  desc: "Your weekly update of the most played tracks", bgColor: "#22543d" },
  { id: 2, name: "Trending India",    image: img10, desc: "Your weekly update of the most played tracks", bgColor: "#742a2a" },
  { id: 3, name: "Trending Global",   image: img16, desc: "Your weekly update of the most played tracks", bgColor: "#44337a" },
  { id: 4, name: "Mega Hits",         image: img11, desc: "Your weekly update of the most played tracks", bgColor: "#234e52" },
  { id: 5, name: "Happy Favorites",   image: img15, desc: "Your weekly update of the most played tracks", bgColor: "#744210" },
];

export const songsData = [
  { id: 0, name: "Naal Nachna",      image: img1,  file: song1, desc: "Punjabi folk dance anthem",     duration: "2:35", genre: "punjabi"  },
  { id: 1, name: "8 Asle",           image: img2,  file: song2, desc: "Raw street rap energy",         duration: "2:41", genre: "punjabi"  },
  { id: 2, name: "Dil Dardeh",       image: img3,  file: song3, desc: "Emotional Punjabi ballad",      duration: "2:32", genre: "punjabi"  },
  { id: 3, name: "Sheesha",          image: img4,  file: song4, desc: "Melodic romantic Punjabi",      duration: "2:50", genre: "romantic" },
  { id: 4, name: "White Brown Black",image: img5,  file: song5, desc: "High-energy hip-hop fusion",    duration: "3:10", genre: "punjabi"  },
  { id: 5, name: "Sift",             image: img14, file: song6, desc: "Chill meditative pop",          duration: "2:45", genre: "pop"      },
  { id: 6, name: "Leja",             image: img7,  file: song7, desc: "Romantic Bollywood melody",     duration: "2:18", genre: "romantic" },
  { id: 7, name: "Wang",             image: img8,  file: song8, desc: "Party floor filler banger",     duration: "2:35", genre: "party"    },
];

export const categoriesData = [
  { id: "punjabi",  name: "Punjabi",  color: "#e8115b", emoji: "🎵" },
  { id: "trending", name: "Trending", color: "#dc148c", emoji: "🔥" },
  { id: "party",    name: "Party",    color: "#608108", emoji: "🎉" },
  { id: "chill",    name: "Chill",    color: "#0d73ec", emoji: "😌" },
  { id: "workout",  name: "Workout",  color: "#e91429", emoji: "💪" },
  { id: "focus",    name: "Focus",    color: "#1e3264", emoji: "🧠" },
  { id: "romantic", name: "Romantic", color: "#8d67ab", emoji: "❤️" },
  { id: "pop",      name: "Pop",      color: "#ba5d07", emoji: "🎤" },
];