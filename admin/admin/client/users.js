// =====================================
// NOVAEARN ADMIN USERS
// =====================================

const API = "http://localhost:5000/api/users";
const token = localStorage.getItem("token");

let users = [];

// ================================
// LOAD USERS
// ================================

async function loadUsers() {

    try {

        const response = await fetch(API, {
            headers: {
                "Authorization": "Bearer " + token,
                "Content-Type": "application/json"
            }
        });

        const data = await response.json();

        if (!data.success) {

            alert(data.message || "Unable to load users");

            return;

        }

        users = data.users;

        displayUsers(users);

        updateCards();

    }

    catch (err) {

        console.log(err);

        document.getElementById("userTable").innerHTML =
        "<tr><td colspan='9'>Server Error</td></tr>";

    }

}

// ================================
// DISPLAY USERS
// ================================

function displayUsers(list) {

    const table = document.getElementById("userTable");

    table.innerHTML = "";

    if(list.length===0){

        table.innerHTML="<tr><td colspan='9'>No users found</td></tr>";

        return;

    }

    list.forEach(user=>{

        table.innerHTML += `

<tr>

<td>${user.id}</td>

<td>${user.username}</td>

<td>${user.email}</td>

<td>${Number(user.balance).toFixed(2)} ETB</td>

<td class="vip">
VIP ${user.vip_level}
</td>

<td>${user.referral_code||"-"}</td>

<td class="${user.role==="admin"?"roleAdmin":"roleUser"}">

${user.role}

</td>

<td>

${new Date(user.created_at).toLocaleDateString()}

</td>

<td>

<button
class="actionBtn vipBtn"
onclick='openEditor(${JSON.stringify(user)})'>

Edit

</button>

<button
class="actionBtn deleteBtn"
onclick="deleteUser(${user.id})">

Delete

</button>

</td>

</tr>

`;

    });

}

// ================================
// SEARCH
// ================================

function searchUsers(){

    const text=document
    .getElementById("search")
    .value
    .toLowerCase();

    const filtered=users.filter(user=>

        user.username.toLowerCase().includes(text)

        ||

        user.email.toLowerCase().includes(text)

    );

    displayUsers(filtered);

}

// ================================
// CARDS
// ================================

function updateCards(){

    document.getElementById("totalUsers").textContent=

    users.length;

    let balance=0;

    let vip=0;

    let admins=0;

    users.forEach(user=>{

        balance+=Number(user.balance);

        if(user.vip_level>0)
            vip++;

        if(user.role==="admin")
            admins++;

    });

    document.getElementById("totalBalance").textContent=

    balance.toFixed(2);

    document.getElementById("vipUsers").textContent=

    vip;

    document.getElementById("adminUsers").textContent=

    admins;

}

// ================================
// EDIT BALANCE
// ================================

async function editBalance(id,current){

    const value=prompt(

        "Enter new balance",

        current

    );

    if(value===null) return;

    await fetch(API+"/"+id+"/balance",{

        method:"PUT",

        headers:{

            "Content-Type":"application/json",

            "Authorization":"Bearer "+token

        },

        body:JSON.stringify({

            balance:value

        })

    });

    loadUsers();

}

// ================================
// CHANGE VIP
// ================================

async function changeVIP(id,current){

    const vip=prompt(

        "VIP Level (0-5)",

        current

    );

    if(vip===null) return;

    await fetch(API+"/"+id+"/vip",{

        method:"PUT",

        headers:{

            "Content-Type":"application/json",

            "Authorization":"Bearer "+token

        },

        body:JSON.stringify({

            vip_level:vip

        })

    });

    loadUsers();

}

// ================================
// CHANGE ROLE
// ================================

async function changeRole(id,current){

    const role=prompt(

        "Role (admin/user)",

        current

    );

    if(role===null) return;

    await fetch(API+"/"+id+"/role",{

        method:"PUT",

        headers:{

            "Content-Type":"application/json",

            "Authorization":"Bearer "+token

        },

        body:JSON.stringify({

            role:role

        })

    });

    loadUsers();

}

// ================================
// DELETE USER
// ================================

async function deleteUser(id){

    if(!confirm("Delete this user?")) return;

    await fetch(API+"/"+id,{

        method:"DELETE",

        headers:{

            "Authorization":"Bearer "+token

        }

    });

    loadUsers();

}

// ================================
// START
// ================================

loadUsers();