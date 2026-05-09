(function () {

  const tema = localStorage.getItem("tema");

  if (tema === "dark") {

    document.documentElement.classList.add("dark");

    document.documentElement.style.background = "#000";

  } else {

    document.documentElement.classList.remove("dark");

    document.documentElement.style.background = "#fff";
  }

})();