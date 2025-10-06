import { useState, useEffect } from "react";
import { supabase } from "../supabaseClient";
import "./chat.css";

export default function ChatWidget() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [menuData, setMenuData] = useState([]);
  const [showReservationForm, setShowReservationForm] = useState(false);
  const [showFoodSelector, setShowFoodSelector] = useState(false);
  const [selectedFood, setSelectedFood] = useState("");
  const [reservationData, setReservationData] = useState({
    name: "",
    email: "",
    phone: "",
    date: "",
    time: "",
    people: 1,
  });

  const keywords = ["menu", "quiero", "reservar", "horario"];

  useEffect(() => {
    loadMenu();
  }, []);

  // Cargar menú con categorías
  const loadMenu = async () => {
    const { data, error } = await supabase
      .from("menu_items")
      .select(`*, category:menu_categories(name)`);

    if (error) {
      console.error("Error al obtener el menú:", error);
      setMessages([{ text: "Error al cargar el menú. Intenta más tarde 😢", user: false }]);
      return;
    }

    setMenuData(data || []);

    const groupedMenu = {};
    data.forEach(item => {
      const cat = item.category?.name || "Sin categoría";
      if (!groupedMenu[cat]) groupedMenu[cat] = [];
      groupedMenu[cat].push(item);
    });

    const menuBlocks = Object.keys(groupedMenu).map(cat => {
      const items = groupedMenu[cat].map(i => `• ${i.name} - $${i.price}`).join("<br>");
      return `<div class=""><strong>${cat}</strong><br>${items}</div>`;
    });

    setMessages([
      { text: "Bienvenido! Aquí está nuestro menú:", user: false },
      { text: menuBlocks.join("<br>"), user: false }
    ]);
  };

  const highlightKeywords = (text) => {
    let highlighted = text;
    keywords.forEach(k => {
      const regex = new RegExp(`(${k})`, "gi");
      highlighted = highlighted.replace(regex, `<span class="keyword">$1</span>`);
    });
    return highlighted;
  };

  const handleMessage = async (message) => {
    let reply = "Lo siento, no entendí tu mensaje 😅";

    if (/menu/i.test(message)) {
      await loadMenu();
      return;
    } else if (/quiero/i.test(message)) {
      setShowFoodSelector(true);
      reply = "Selecciona el plato que quieres:";
    } else if (/reservar|reserva/i.test(message)) {
      setShowReservationForm(true);
      reply = "Por favor completa el formulario para hacer tu reserva:";
    } else if (/horario|hora/i.test(message)) {
      reply = "Abrimos todos los días de 11:00 AM a 11:00 PM 🕒";
    }

    setMessages(prev => [
      ...prev,
      { text: message, user: true },
      { text: reply, user: false }
    ]);
  };

  const sendMessage = () => {
    if (!input.trim()) return;
    handleMessage(input);
    setInput("");
  };

  // Cuando se selecciona un plato del dropdown
  const selectFood = (e) => {
    const foodName = e.target.value;
    setSelectedFood(foodName);
    setShowFoodSelector(false);
    setMessages(prev => [
      ...prev,
      { text: `Quiero ${foodName}`, user: true },
      { text: `Perfecto! Has seleccionado: ${foodName} 🍽️`, user: false }
    ]);
  };

  return (
    <div className="chat-widget">
      <div className="chat-header">🍽️ Restaurante Chat</div>

      {/* Botones interactivos */}
      <div className="chat-keywords">
        {keywords.map(k => (
          <button key={k} onClick={() => handleMessage(k)}>
            {k}
          </button>
        ))}
      </div>

      <div className="chat-body">
        {messages.map((msg, i) => (
          <div
            key={i}
            className={`chat-msg ${msg.user ? "user" : "bot"}`}
            dangerouslySetInnerHTML={{
              __html: msg.user ? msg.text : highlightKeywords(msg.text)
            }}
          ></div>
        ))}

        {/* Selector de comidas */}
        {showFoodSelector && (
          <div className="food-selector">
            <select onChange={selectFood} defaultValue="">
              <option value="" disabled>Selecciona un plato</option>
              {menuData.map(item => (
                <option key={item.id} value={item.name}>
                  {item.name} - ${item.price}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Formulario de reserva */}
        {showReservationForm && (
          <div className="reservation-form">
            <input
              type="text"
              placeholder="Nombre"
              value={reservationData.name}
              onChange={(e) => setReservationData({ ...reservationData, name: e.target.value })}
            />
            <input
              type="email"
              placeholder="Correo electrónico"
              value={reservationData.email}
              onChange={(e) => setReservationData({ ...reservationData, email: e.target.value })}
            />
            <input
              type="tel"
              placeholder="Teléfono"
              value={reservationData.phone}
              onChange={(e) => setReservationData({ ...reservationData, phone: e.target.value })}
            />
            <input
              type="date"
              value={reservationData.date}
              onChange={(e) => setReservationData({ ...reservationData, date: e.target.value })}
            />
            <input
              type="time"
              value={reservationData.time}
              onChange={(e) => setReservationData({ ...reservationData, time: e.target.value })}
            />
            <input
              type="number"
              min="1"
              placeholder="Número de personas"
              value={reservationData.people}
              onChange={(e) => setReservationData({ ...reservationData, people: Number(e.target.value) })}
            />
            <button onClick={async () => {
              const { error } = await supabase.from("reservations").insert([reservationData]);
              if (error) alert("Error: " + error.message);
              else {
                setMessages(prev => [...prev, { text: "Reserva registrada con éxito! 🎉", user: false }]);
                setShowReservationForm(false);
              }
            }}>Reservar</button>
          </div>
        )}
      </div>

      <div className="chat-footer">
        <input
          type="text"
          placeholder="Escribe tu mensaje..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && sendMessage()}
        />
        <button onClick={sendMessage}>Enviar</button>
      </div>
    </div>
  );
}
