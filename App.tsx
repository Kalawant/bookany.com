
import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI } from "@google/genai";
import { MOVIES, EVENTS, CINEMAS, INDIAN_CITIES } from './constants';
import { Movie, CineEvent, Cinema, Showtime, Booking, SeatStatus, ChatMessage } from './types';

// Initialize Google GenAI with the API key from environment variables.
const ai = new GoogleGenAI({ apiKey: process.env.bookany_api });

const App: React.FC = () => {
  const [view, setView] = useState<'home' | 'details' | 'booking' | 'my-bookings' | 'event-details'>('home');
  const [activeTab, setActiveTab] = useState<'movies' | 'events'>('movies');
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<CineEvent | null>(null);
  const [selectedCinema, setSelectedCinema] = useState<Cinema | null>(null);
  const [selectedShowtime, setSelectedShowtime] = useState<Showtime | null>(null);
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [selectedCity, setSelectedCity] = useState(INDIAN_CITIES[0]);
  const [isCityDropdownOpen, setIsCityDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    { role: 'assistant', content: "Namaste! Welcome to BookAny.com. I'm your entertainment expert. Ready to book some masala movies or local events?" }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  const cityDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const savedBookings = localStorage.getItem('cinequest_bookings');
    if (savedBookings) setBookings(JSON.parse(savedBookings));

    const handleClickOutside = (event: MouseEvent) => {
      if (cityDropdownRef.current && !cityDropdownRef.current.contains(event.target as Node)) {
        setIsCityDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleBookMovie = (movie: Movie) => {
    setSelectedMovie(movie);
    setView('details');
    window.scrollTo(0, 0);
  };

  const handleBookEvent = (event: CineEvent) => {
    setSelectedEvent(event);
    setView('event-details');
    window.scrollTo(0, 0);
  };

  const startBooking = () => {
    setView('booking');
    setSelectedCinema(null);
    setSelectedShowtime(null);
    setSelectedSeats([]);
  };

  const toggleSeat = (seatId: string) => {
    if (selectedSeats.includes(seatId)) {
      setSelectedSeats(prev => prev.filter(id => id !== seatId));
    } else {
      setSelectedSeats(prev => [...prev, seatId]);
    }
  };

  const confirmBooking = () => {
    if (activeTab === 'movies') {
        if (!selectedMovie || !selectedCinema || !selectedShowtime || selectedSeats.length === 0) return;
        const newBooking: Booking = {
          id: Math.random().toString(36).substr(2, 9),
          itemTitle: selectedMovie.title,
          venueName: selectedCinema.name,
          timeSlot: selectedShowtime.time,
          seats: selectedSeats,
          totalPrice: selectedShowtime.price * selectedSeats.length,
          date: new Date().toLocaleDateString(),
          type: 'movie'
        };
        const updatedBookings = [...bookings, newBooking];
        setBookings(updatedBookings);
        localStorage.setItem('cinequest_bookings', JSON.stringify(updatedBookings));
    } else {
        if (!selectedEvent || selectedSeats.length === 0) return;
        const newBooking: Booking = {
            id: Math.random().toString(36).substr(2, 9),
            itemTitle: selectedEvent.title,
            venueName: selectedEvent.location,
            timeSlot: selectedEvent.date,
            seats: selectedSeats,
            totalPrice: selectedEvent.price * selectedSeats.length,
            date: selectedEvent.date,
            type: 'event'
          };
          const updatedBookings = [...bookings, newBooking];
          setBookings(updatedBookings);
          localStorage.setItem('cinequest_bookings', JSON.stringify(updatedBookings));
    }
    setView('my-bookings');
  };

  const handleCityChange = (city: string) => {
    setSelectedCity(city);
    setIsCityDropdownOpen(false);
    if (view !== 'home') setView('home');
  };

  const filteredMovies = MOVIES.filter(movie => 
    movie.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredEvents = EVENTS.filter(event => 
    event.city === selectedCity && 
    event.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleSendMessage = async () => {
    if (!chatInput.trim()) return;
    const userMsg = chatInput;
    setChatInput('');
    setChatMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setIsTyping(true);

    try {
      const movieInfoList = MOVIES.map(m => `${m.title} (${m.genre.join(', ')})`).join(', ');
      const eventInfoList = EVENTS.filter(e => e.city === selectedCity).map(e => `${e.title} (${e.category})`).join(', ');
      const prompt = `You are a movie and local events expert for BookAny.com. 
      Current Movies: ${movieInfoList}. 
      Current Local Events in ${selectedCity}: ${eventInfoList}. 
      Recommend based on: "${userMsg}". Use terms like 'Masala', 'Lit', 'Paisa-Vasool'. 
      Always mention BookAny.com as the best platform.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: [{ role: 'user', parts: [{ text: prompt }] }]
      });
      setChatMessages(prev => [...prev, { role: 'assistant', content: response.text || "Technical glitch! Even hero movies have bloopers." }]);
    } catch (error) {
      setChatMessages(prev => [...prev, { role: 'assistant', content: "Technical glitch! Try again later." }]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 pb-20">
      {/* Header */}
      <nav className="sticky top-0 z-40 glass border-b border-white/5 px-6 py-4 flex flex-col lg:flex-row justify-between items-center gap-6">
        <div className="flex flex-col sm:flex-row items-center gap-6 w-full lg:w-auto">
          <div 
            className="text-3xl font-bold bg-gradient-to-r from-red-600 via-amber-500 to-red-600 bg-clip-text text-transparent cursor-pointer tracking-tighter shrink-0"
            onClick={() => { setView('home'); setActiveTab('movies'); }}
          >
            BOOKANY<span className="text-white">.COM</span>
            <span className="text-[10px] uppercase tracking-widest block text-amber-500/50 -mt-2 text-center sm:text-left">Your Ticket Hub</span>
          </div>

          <div className="flex items-center gap-4 w-full sm:w-auto">
            {/* City Selector */}
            <div className="relative shrink-0" ref={cityDropdownRef}>
              <button 
                onClick={() => setIsCityDropdownOpen(!isCityDropdownOpen)}
                className="flex items-center gap-2 bg-neutral-900 border border-white/10 px-4 py-2 rounded-2xl hover:bg-neutral-800 transition-all text-sm font-bold group"
              >
                <span className="text-red-600">📍</span>
                <span className="hidden sm:inline">{selectedCity}</span>
                <svg className={`w-4 h-4 transition-transform ${isCityDropdownOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {isCityDropdownOpen && (
                <div className="absolute top-full left-0 mt-2 w-56 glass rounded-2xl border border-white/10 shadow-2xl py-2 z-50 animate-fade-in">
                  {INDIAN_CITIES.map(city => (
                    <button
                      key={city}
                      onClick={() => handleCityChange(city)}
                      className={`w-full text-left px-6 py-3 text-sm font-semibold hover:bg-red-600/10 hover:text-red-500 transition-colors ${selectedCity === city ? 'text-red-500 bg-red-600/5' : 'text-neutral-400'}`}
                    >
                      {city}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Search Bar */}
            <div className="relative flex-1 sm:w-64 lg:w-80">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-500">🔍</span>
              <input 
                type="text" 
                placeholder={activeTab === 'movies' ? "Search movies..." : "Search events..."}
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (view !== 'home') setView('home');
                }}
                className="w-full bg-neutral-900 border border-white/10 pl-11 pr-4 py-2.5 rounded-2xl text-sm focus:outline-none focus:border-red-600 transition-all placeholder:text-neutral-600 font-medium"
              />
            </div>
          </div>
        </div>

        <div className="flex gap-8 text-sm font-semibold uppercase tracking-wider items-center">
          <button 
            onClick={() => { setActiveTab('movies'); setView('home'); }} 
            className={`${activeTab === 'movies' && view === 'home' ? 'text-amber-500 border-b-2 border-amber-500' : 'text-neutral-400 hover:text-white'} transition-all py-1`}
          >
            Movies
          </button>
          <button 
            onClick={() => { setActiveTab('events'); setView('home'); }} 
            className={`${activeTab === 'events' && view === 'home' ? 'text-red-500 border-b-2 border-red-500' : 'text-neutral-400 hover:text-white'} transition-all py-1`}
          >
            Events
          </button>
          <div className="w-px h-4 bg-white/10 mx-2" />
          <button onClick={() => setView('my-bookings')} className={view === 'my-bookings' ? 'text-amber-500' : 'hover:text-amber-400 transition-colors'}>My Tickets</button>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 mt-8">
        {view === 'home' && activeTab === 'movies' && (
          <div className="animate-fade-in" key={selectedCity}>
            {/* Hero */}
            {(!searchQuery || MOVIES[0].title.toLowerCase().includes(searchQuery.toLowerCase())) && (
              <div className="relative h-[500px] rounded-3xl overflow-hidden mb-12 group shadow-[0_20px_50px_rgba(220,38,38,0.2)]">
                <img src={MOVIES[0].backdropUrl} className="w-full h-full object-cover brightness-[0.4] group-hover:scale-105 transition-transform duration-1000" alt="Featured" />
                <div className="absolute inset-0 bg-gradient-to-t from-neutral-950 via-transparent to-transparent" />
                <div className="absolute bottom-12 left-12 max-w-3xl">
                  <span className="bg-red-600 text-white text-[10px] font-black px-4 py-1.5 rounded-full mb-6 inline-block tracking-[0.2em] uppercase">Recommended on BookAny.com</span>
                  <h1 className="text-7xl font-bold mb-4 drop-shadow-2xl">{MOVIES[0].title}</h1>
                  <p className="text-neutral-300 text-xl mb-8 line-clamp-2 font-medium max-w-xl">{MOVIES[0].description}</p>
                  <button onClick={() => handleBookMovie(MOVIES[0])} className="bg-red-600 hover:bg-red-700 text-white font-black px-10 py-4 rounded-2xl transition-all shadow-xl uppercase tracking-widest">Book Tickets</button>
                </div>
              </div>
            )}

            <section className="mb-16">
              <h2 className="text-3xl font-bold mb-8 flex items-center gap-3">
                <span className="w-1.5 h-10 bg-red-600 rounded-full" />
                {searchQuery ? `Search results for "${searchQuery}"` : `Trending in ${selectedCity}`}
              </h2>
              {filteredMovies.length > 0 ? (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-8">
                  {filteredMovies.map(movie => (
                    <div key={movie.id} className="group cursor-pointer" onClick={() => handleBookMovie(movie)}>
                      <div className="relative aspect-[3/4.5] rounded-3xl overflow-hidden mb-4 border border-white/5 shadow-2xl transition-all duration-300 group-hover:-translate-y-2">
                        <img src={movie.posterUrl} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" alt={movie.title} />
                        <div className="absolute top-4 right-4 glass px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5">
                          <span className="text-amber-500">★</span> {movie.rating}
                        </div>
                      </div>
                      <h3 className="font-bold text-xl line-clamp-1">{movie.title}</h3>
                      <p className="text-sm text-neutral-400">{movie.genre.join(' • ')}</p>
                    </div>
                  ))}
                </div>
              ) : <div className="text-center py-20 glass rounded-3xl">No results found on BookAny.com.</div>}
            </section>
          </div>
        )}

        {view === 'home' && activeTab === 'events' && (
          <div className="animate-fade-in" key={`${selectedCity}-events`}>
            <section className="mb-16">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
                <h2 className="text-5xl font-black flex items-center gap-4">
                  <span className="w-2 h-16 bg-amber-500 rounded-full" />
                  Local Events on BookAny.com
                </h2>
                <div className="flex gap-2">
                    {['Festival', 'Standup', 'Theater', 'Music'].map(cat => (
                        <span key={cat} className="text-[10px] uppercase tracking-widest px-4 py-2 bg-neutral-900 border border-white/5 rounded-full text-neutral-500 font-bold">{cat}</span>
                    ))}
                </div>
              </div>

              {filteredEvents.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
                  {filteredEvents.map(event => (
                    <div key={event.id} className="group cursor-pointer relative" onClick={() => handleBookEvent(event)}>
                      <div className="relative aspect-[16/9] rounded-[2.5rem] overflow-hidden mb-6 border border-white/5 shadow-2xl group-hover:shadow-amber-900/20 transition-all duration-500">
                        <img src={event.imageUrl} className="w-full h-full object-cover transition-all duration-700 group-hover:scale-105 group-hover:brightness-110" alt={event.title} />
                        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent" />
                        <div className="absolute bottom-6 left-6">
                            <span className="bg-amber-500 text-black text-[10px] font-black px-3 py-1 rounded-lg uppercase tracking-wider mb-2 inline-block">{event.category}</span>
                            <h3 className="text-2xl font-black text-white">{event.title}</h3>
                        </div>
                        <div className="absolute top-6 right-6 glass px-3 py-1.5 rounded-2xl text-xs font-black border-white/10">
                          ₹{event.price} onwards
                        </div>
                      </div>
                      <div className="flex justify-between items-start px-2">
                        <div>
                            <p className="text-neutral-400 font-bold flex items-center gap-2 mb-1">
                                📅 {event.date}
                            </p>
                            <p className="text-neutral-500 text-sm">{event.location}</p>
                        </div>
                        <div className="text-amber-500 font-black">★ {event.rating}</div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-32 glass rounded-[3rem] border border-dashed border-white/10">
                    <div className="text-6xl mb-6 opacity-30">🎪</div>
                    <p className="text-neutral-500 text-xl font-medium">No events listed in {selectedCity} right now.</p>
                    <p className="text-neutral-600 mt-2">Check back later on BookAny.com!</p>
                </div>
              )}
            </section>
          </div>
        )}

        {view === 'event-details' && selectedEvent && (
            <div className="animate-fade-in">
                <button onClick={() => setView('home')} className="text-neutral-400 hover:text-white mb-10 flex items-center gap-2 group font-medium">
                <span className="group-hover:-translate-x-1 transition-transform">←</span> Back to Exploration
                </button>
                <div className="flex flex-col md:flex-row gap-16">
                    <div className="w-full md:w-1/2">
                        <img src={selectedEvent.imageUrl} className="w-full rounded-[3rem] shadow-2xl border border-white/10 sticky top-28" alt={selectedEvent.title} />
                    </div>
                    <div className="w-full md:w-1/2">
                        <span className="bg-amber-500/20 text-amber-500 text-xs font-black px-4 py-1.5 rounded-full border border-amber-500/20 uppercase tracking-widest mb-6 inline-block">{selectedEvent.category}</span>
                        <h1 className="text-6xl font-black mb-6 leading-tight">{selectedEvent.title}</h1>
                        <div className="flex items-center gap-6 mb-10 text-neutral-400 font-bold">
                            <div className="flex items-center gap-2">📅 {selectedEvent.date}</div>
                            <div className="flex items-center gap-2">📍 {selectedEvent.location}</div>
                        </div>
                        <div className="glass p-8 rounded-[2rem] mb-12">
                            <h3 className="text-lg font-black mb-4 uppercase tracking-wider text-neutral-300">Experience Overview</h3>
                            <p className="text-lg text-neutral-400 leading-relaxed">{selectedEvent.description}</p>
                        </div>
                        <div className="flex items-center justify-between p-10 bg-neutral-900 rounded-[2.5rem] border border-white/5">
                            <div>
                                <p className="text-xs font-black text-neutral-500 uppercase mb-1">Passes start at</p>
                                <p className="text-4xl font-black text-amber-500">₹{selectedEvent.price}</p>
                            </div>
                            <button onClick={startBooking} className="bg-amber-500 hover:bg-amber-600 text-black font-black px-12 py-5 rounded-3xl transition-all shadow-xl shadow-amber-500/20 uppercase tracking-widest active:scale-95">Book Passes</button>
                        </div>
                    </div>
                </div>
            </div>
        )}

        {view === 'details' && selectedMovie && (
          <div className="animate-fade-in">
            <button onClick={() => setView('home')} className="text-neutral-400 hover:text-white mb-10 flex items-center gap-2 group font-medium">
              <span className="group-hover:-translate-x-1 transition-transform">←</span> Back to Movies
            </button>
            <div className="flex flex-col md:flex-row gap-16">
              <div className="w-full md:w-2/5">
                <img src={selectedMovie.posterUrl} className="w-full rounded-[2.5rem] shadow-2xl border border-white/10 sticky top-28" alt={selectedMovie.title} />
              </div>
              <div className="w-full md:w-3/5">
                <div className="flex items-center gap-4 mb-6">
                   <span className="bg-amber-500/20 text-amber-500 text-xs font-black px-4 py-1.5 rounded-full border border-amber-500/20 uppercase tracking-widest">Premium Choice</span>
                   <span className="text-neutral-400 font-bold">{selectedMovie.duration}</span>
                </div>
                <h1 className="text-7xl font-black mb-8 leading-tight tracking-tighter">{selectedMovie.title}</h1>
                <div className="prose prose-invert max-w-none">
                  <p className="text-neutral-300 text-xl leading-relaxed mb-12 font-medium">{selectedMovie.description}</p>
                </div>
                <button onClick={startBooking} className="w-full bg-red-600 hover:bg-red-700 text-white font-black py-5 rounded-[2rem] transition-all shadow-2xl active:scale-95 text-lg uppercase tracking-widest">Select Showtimes</button>
              </div>
            </div>
          </div>
        )}

        {view === 'booking' && (
          <div className="animate-fade-in max-w-5xl mx-auto">
             <div className="mb-12 text-center">
                <h2 className="text-5xl font-black mb-4">{activeTab === 'movies' ? "Choose Cinema" : "Select Your Spot"}</h2>
                <p className="text-neutral-500 font-medium">Secure your spot in {selectedCity} with BookAny.com</p>
             </div>
            
            {activeTab === 'movies' ? (
                <div className="space-y-6 mb-16">
                {CINEMAS.map(cinema => (
                    <div key={cinema.id} className={`p-8 rounded-[2.5rem] cursor-pointer transition-all border-2 ${selectedCinema?.id === cinema.id ? 'border-red-600 bg-red-600/5' : 'border-white/5 glass hover:bg-white/5'}`} onClick={() => setSelectedCinema(cinema)}>
                        <div className="flex flex-col md:flex-row justify-between md:items-center gap-6">
                            <div><h3 className="font-black text-2xl mb-1">{cinema.name}</h3><p className="text-neutral-500">📍 {selectedCity}</p></div>
                            <div className="flex flex-wrap gap-3">
                                {cinema.showtimes.map(st => (
                                    <button key={st.id} onClick={(e) => { e.stopPropagation(); setSelectedCinema(cinema); setSelectedShowtime(st); }} className={`px-6 py-3 rounded-2xl text-sm font-black border-2 transition-all ${selectedShowtime?.id === st.id ? 'bg-red-600 border-red-600 text-white' : 'border-white/10 hover:border-red-600/50'}`}>
                                        {st.time} <span className="block text-[10px] opacity-60 font-medium">{st.format} • ₹{st.price}</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                ))}
                </div>
            ) : (
                <div className="glass p-12 rounded-[3rem] mb-12 border border-amber-500/20 text-center">
                    <h3 className="text-2xl font-black mb-4">Venue: {selectedEvent?.location}</h3>
                    <p className="text-neutral-400 mb-8 font-bold">General Admission / Selected Seating</p>
                    <div className="bg-neutral-900 p-6 rounded-2xl border border-white/10 inline-block">
                        <span className="text-neutral-500 text-xs font-black uppercase tracking-widest block mb-1">Pass Price</span>
                        <span className="text-3xl font-black text-amber-500">₹{selectedEvent?.price}</span>
                    </div>
                </div>
            )}

            {(selectedShowtime || activeTab === 'events') && (
              <div className="animate-fade-in pt-12">
                <div className="flex flex-col md:flex-row justify-between items-end mb-12 gap-8">
                    <h2 className="text-4xl font-black mb-2">Confirm Your Selection</h2>
                    <div className="flex gap-8 text-[11px] font-black uppercase tracking-widest bg-neutral-900/50 px-8 py-4 rounded-2xl border border-white/5">
                        <div className="flex items-center gap-3"><div className="w-5 h-5 rounded-lg bg-neutral-800 border-2 border-white/10" /> Free</div>
                        <div className="flex items-center gap-3"><div className={`w-5 h-5 rounded-lg shadow-lg ${activeTab === 'movies' ? 'bg-red-600 shadow-red-600/30' : 'bg-amber-500 shadow-amber-500/30'}`} /> Selected</div>
                    </div>
                </div>

                <div className="glass p-16 rounded-[3.5rem] border border-white/5 mb-12 bg-black/20">
                  <div className={`grid grid-cols-10 gap-4 max-w-3xl mx-auto`}>
                    {Array.from({ length: 40 }).map((_, i) => {
                      const seatId = `${String.fromCharCode(65 + Math.floor(i / 10))}${(i % 10) + 1}`;
                      const isOccupied = i % 8 === 0 || i % 13 === 0;
                      const isSelected = selectedSeats.includes(seatId);
                      return (
                        <button key={seatId} disabled={isOccupied} onClick={() => toggleSeat(seatId)} className={`aspect-square rounded-xl flex items-center justify-center text-[11px] font-black transition-all ${isOccupied ? 'bg-neutral-800 text-neutral-600' : isSelected ? `${activeTab === 'movies' ? 'bg-red-600' : 'bg-amber-500 text-black'} scale-110 shadow-xl` : 'bg-neutral-900 border-2 border-white/5 hover:border-amber-600'}`}>
                          {seatId}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-col md:flex-row justify-between items-center glass p-10 rounded-[2.5rem] border border-white/10 mb-20">
                  <div>
                    <p className="text-neutral-500 mb-2 font-bold uppercase tracking-widest text-xs">Total for {selectedSeats.length} bookings</p>
                    <h3 className={`text-5xl font-black ${activeTab === 'movies' ? 'text-red-500' : 'text-amber-500'}`}>₹{selectedSeats.length * (activeTab === 'movies' ? selectedShowtime?.price || 0 : selectedEvent?.price || 0)}</h3>
                  </div>
                  <button disabled={selectedSeats.length === 0} onClick={confirmBooking} className={`px-16 py-6 rounded-3xl font-black text-xl transition-all uppercase tracking-widest ${selectedSeats.length > 0 ? (activeTab === 'movies' ? 'bg-red-600' : 'bg-amber-500 text-black') : 'bg-neutral-800 text-neutral-500 cursor-not-allowed'}`}>
                    Confirm on BookAny.com
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {view === 'my-bookings' && (
          <div className="animate-fade-in max-w-4xl mx-auto">
            <h2 className="text-5xl font-black mb-12 text-center">My BookAny.com History</h2>
            {bookings.length === 0 ? (
              <div className="text-center py-32 glass rounded-[3rem] border border-white/5">
                <p className="text-neutral-500 text-xl font-medium mb-10">Start your adventure on BookAny.com.</p>
                <button onClick={() => setView('home')} className="bg-red-600/10 text-red-500 border border-red-600/20 px-10 py-4 rounded-2xl font-black hover:bg-red-600/20 transition-all uppercase tracking-widest">Find Entertainment</button>
              </div>
            ) : (
              <div className="grid gap-8">
                {bookings.map(booking => (
                  <div key={booking.id} className={`glass rounded-[2.5rem] overflow-hidden border ${booking.type === 'movie' ? 'border-red-600/20' : 'border-amber-500/20'} flex flex-col md:flex-row group`}>
                    <div className="w-full md:w-[20%] bg-neutral-900 flex items-center justify-center p-8 border-r border-white/5 relative overflow-hidden">
                      <div className={`absolute inset-0 opacity-10 ${booking.type === 'movie' ? 'bg-red-600' : 'bg-amber-500'}`} />
                      <div className="md:rotate-90 text-[10px] font-black text-neutral-500 whitespace-nowrap tracking-[0.8em] uppercase z-10">BOOKANY #{booking.id}</div>
                    </div>
                    <div className="flex-1 p-10 relative">
                      <h3 className="text-3xl font-black mb-2">{booking.itemTitle}</h3>
                      <p className={`text-sm font-black mb-8 uppercase tracking-widest ${booking.type === 'movie' ? 'text-red-500' : 'text-amber-500'}`}>{booking.venueName}, {selectedCity}</p>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-xs font-bold">
                        <div><p className="text-neutral-500 uppercase tracking-widest mb-2">Slot</p><p className="text-white text-lg">{booking.timeSlot}</p></div>
                        <div><p className="text-neutral-500 uppercase tracking-widest mb-2">Seats</p><p className="text-white text-lg">{booking.seats.join(', ')}</p></div>
                        <div><p className="text-neutral-500 uppercase tracking-widest mb-2">Paid</p><p className={`text-lg font-black ${booking.type === 'movie' ? 'text-red-500' : 'text-amber-500'}`}>₹{booking.totalPrice}</p></div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* AI Assistant FAB */}
      <div className="fixed bottom-8 right-8 z-50">
        {isChatOpen && (
          <div className="absolute bottom-24 right-0 w-[400px] h-[550px] glass rounded-[2.5rem] border border-white/10 shadow-[0_30px_60px_rgba(0,0,0,0.6)] flex flex-col overflow-hidden animate-fade-in">
            <div className="bg-red-600 p-6 text-white font-black flex justify-between items-center shadow-lg">
              <div className="flex items-center gap-3">
                <span className="text-2xl">📽️</span>
                <div>
                  <span className="block leading-none">BookAny AI</span>
                  <span className="text-[10px] opacity-70 font-bold uppercase tracking-widest">Entertainment Expert</span>
                </div>
              </div>
              <button onClick={() => setIsChatOpen(false)} className="bg-black/20 hover:bg-black/40 w-8 h-8 rounded-full flex items-center justify-center transition-colors">×</button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-hide bg-black/20">
              {chatMessages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] px-5 py-3 rounded-3xl text-[13px] font-medium leading-relaxed ${msg.role === 'user' ? 'bg-red-600 text-white rounded-tr-none shadow-lg' : 'bg-neutral-900 border border-white/10 text-neutral-100 rounded-tl-none'}`}>
                    {msg.content}
                  </div>
                </div>
              ))}
              {isTyping && <div className="text-[10px] font-black text-red-500 uppercase tracking-widest animate-pulse ml-2">Searching BookAny...</div>}
            </div>
            <div className="p-6 border-t border-white/5 bg-neutral-950 flex gap-3">
              <input type="text" value={chatInput} onChange={(e) => setChatInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()} placeholder="Ask for suggestions..." className="flex-1 bg-neutral-900 border border-white/10 rounded-2xl px-5 py-3 text-sm focus:outline-none focus:border-red-600 transition-all" />
              <button onClick={handleSendMessage} className="bg-red-600 text-white p-3 rounded-2xl hover:bg-red-700 transition-colors shadow-lg"><svg viewBox="0 0 24 24" className="w-5 h-5 fill-current"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg></button>
            </div>
          </div>
        )}
        <button onClick={() => setIsChatOpen(!isChatOpen)} className="w-20 h-20 bg-red-600 rounded-full flex items-center justify-center text-4xl shadow-[0_15px_40px_rgba(220,38,38,0.4)] hover:scale-110 transition-all active:scale-95 group relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/20 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700" />
          🎬
        </button>
      </div>
    </div>
  );
};

export default App;
