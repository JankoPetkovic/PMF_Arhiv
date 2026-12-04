export default function Logo()
{
    // Logo je crtan za svetlu podlogu, pa je zadržava i u tamnoj temi.
    return(
        <a href="/" aria-label="PMF Arhiv, početna" className="block w-21 rounded-lg bg-[#e4e4e6]">
            <img src="/images/logo_tekst.svg" alt="" className="w-full"/>
        </a>
    )
}
