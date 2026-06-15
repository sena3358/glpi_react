import { useState, useEffect } from "react";
import { fetchSqlite } from "../../services/fetchSqlite";

export default function TableauCouts() {
  const [couts, setCouts] = useState([]);

  useEffect(() => {
    fetchSqlite("/api/cout-ticket").then(setCouts);
  }, []);

  const total = couts.reduce((sum, c) => sum + c.valeur, 0);

  return (
    <div>
      <h3>Total : {total} €</h3>
      <table>
        <tbody>
          {couts.map(c => (
            <tr key={c.id_cout}>
              <td>Ticket #{c.glpi_id_ticket}</td>
              <td>{c.valeur} €</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

