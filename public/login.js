const toggle = document.getElementById("hp");
const linkColor = document.getElementById("link");
const spa = document.getElementById("sp")

const loginSection = document.getElementById("login-section");
const registerSection = document.getElementById("register-section");

const registerLink = document.getElementById("reg");
const loginLink = document.getElementById("login-link");

function change() {
    toggle.style.backgroundColor = "#1B4332";
    linkColor.style.color = "#F8F9FA";
    spa.style.color = "#F8F9FA"
}

function color() {
    toggle.style.backgroundColor = "white";
    linkColor.style.color = "grey";
    spa.style.color = "grey"
}

toggle.addEventListener("mouseover", change);
toggle.addEventListener("mouseout", color);


registerLink.addEventListener("click", function(event) {
    event.preventDefault();

    loginSection.style.display = "none";
    registerSection.style.display = "block";
    toggle.style.minHeight = "470px";
});

// Show login form
loginLink.addEventListener("click", function(event) {
    event.preventDefault();

    registerSection.style.display = "none";
    loginSection.style.display = "block";
    toggle.style.minHeight = "370px";
});

// Registration inputs
const fullName = document.getElementById("full-name");
const registerEmail = document.getElementById("register-email");
const registerPassword = document.getElementById("register-password");
const confirmPassword = document.getElementById("confirm-password");
const registerButton = document.getElementById("register-button");

registerButton.addEventListener("click", async function() {

    const full_name = fullName.value;
    const email = registerEmail.value;
    const password = registerPassword.value;
    const confirm_password = confirmPassword.value
    
    if(password !== confirm_password){
        alert("Paswords do not match");
        return;
    }
    // Send registartion data to the backend 
    try{
        const response = await fetch("/api/register",{
            method: "POST",
            headers: {
                "Content-type": "application/json"
            },
            body: JSON.stringify({
                full_name: full_name,
                email: email,
                password: password
            })
        })
        const data = await response.json()
       if(response.ok){
        registerSection.style.display = "none"
        loginSection.style.display = "block"
        toggle.style.minHeight = "370px";

        fullName.value = "";
        registerEmail.value = "";
        registerPassword.value = "";
        confirmPassword.value = "";
        alert("Registration successful! Please log in")
        } else{
            alert(data.message)
        }
        
        // alert(data.message)
    } catch(error){
        console.error("Registration error:",error);
        alert("Unable to connect to server");
    }
});

const loginEmail = document.getElementById("login-email")
const loginPassword = document.getElementById("login-password")
const loginButton = document.getElementById("login-button")

loginButton.addEventListener("click", async(req,res) =>{
    const email = loginEmail.value
    const password = loginPassword.value

    try{
        const response = await fetch("/api/login",{
            method: "POST",
            headers: {
                "Content-type": "application/json"
            },
            body: JSON.stringify({
                email:email,
                password:password
            })
        })
        const data = await response.json()
       
        if (response.ok){
            sessionStorage.setItem("studentName",data.full_name)
            window.location.href = "/dashboard";
        } else{
            alert(data.message)
        }
    } catch(error){
        console.error("Login error",error)
        return res.status(500).json({
            message: "Internal server error"

        })
    }
});


