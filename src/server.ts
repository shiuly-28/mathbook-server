import cookieParser from "cookie-parser";
import express from 'express'

const app = express();
app.use(express.json());
app.use(cookieParser())

app.get('/', (req, res) => {
    res.send("MathBook server running")
})

const port = process.env.PORT || 5000;
app.listen(port, () => console.log(`Server running on port ${port}`))

npg_5d3tBzuJrhgl