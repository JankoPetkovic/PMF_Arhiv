// "Osnovne akademske studije" -> "OAS", "Master..." -> "MAS", "Doktorske..." -> "DAS"
const SKRACENICE = {
    'osnovne akademske studije': 'OAS',
    'master akademske studije': 'MAS',
    'doktorske akademske studije': 'DAS',
};

export default function skracenicaNivoaStudija(nivoStudija) {
    return SKRACENICE[String(nivoStudija ?? '').trim().toLowerCase()] ?? 'Nivo studija';
}
